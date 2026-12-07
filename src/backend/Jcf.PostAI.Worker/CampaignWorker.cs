using System.Collections.Concurrent;
using Jcf.PostAI.Core.Campaigns;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Instagram;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Jcf.PostAI.Worker;

/// <summary>Verifica de tempos em tempos as campanhas ativas e publica os stories devidos.</summary>
public class CampaignWorker(IServiceScopeFactory scopes, StoreClock clock, ILogger<CampaignWorker> logger) : BackgroundService
{
    private static readonly TimeSpan CheckInterval = TimeSpan.FromMinutes(1);

    // Bem acima do tempo máximo de um envio.
    private static readonly TimeSpan InterruptedAfter = TimeSpan.FromMinutes(30);

    /// <summary>Envios em andamento, um por perfil; um envio demorado não atrasa os outros perfis.</summary>
    private readonly ConcurrentDictionary<Guid, Task> _running = new();

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        logger.LogInformation("Worker de campanhas iniciado; verifica a cada {Seconds} segundos", CheckInterval.TotalSeconds);
        var isDatabaseReady = false;
        try
        {
            while (true)
            {
                try
                {
                    isDatabaseReady = isDatabaseReady || await IsDatabaseReadyAsync(stoppingToken);
                    if (isDatabaseReady)
                    {
                        await CheckAsync(stoppingToken);
                    }
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    // Uma queda do banco, por exemplo, não pode encerrar o worker.
                    logger.LogError(ex, "Falha ao verificar as campanhas");
                }
                await Task.Delay(GetTimeUntilNextCheck(), stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // O servidor está parando: deixa terminar o que já começou.
            await Task.WhenAll(_running.Values);
        }
    }

    /// <summary>
    /// Verifica sempre no começo do minuto: os stories saem no horário e o minuto final de uma janela não é pulado.
    /// </summary>
    private TimeSpan GetTimeUntilNextCheck() =>
        CheckInterval - TimeSpan.FromTicks(clock.UtcNow.Ticks % CheckInterval.Ticks);

    /// <summary>Quem aplica as migrations é a API; o worker só espera por elas.</summary>
    private async Task<bool> IsDatabaseReadyAsync(CancellationToken ct)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (!(await db.Database.GetPendingMigrationsAsync(ct)).Any())
        {
            return true;
        }
        logger.LogWarning("O banco ainda não está atualizado. Aguardando a API aplicar as migrations");
        return false;
    }

    private async Task CheckAsync(CancellationToken ct)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        await CloseInterruptedAsync(db, ct);
        if (await db.PublishingSettings.AnyAsync(s => s.IsPaused, ct))
        {
            return;
        }

        var today = clock.Today;
        var profileIds = await db.Campaigns
            .Where(c => c.IsEnabled && c.StartDate <= today && c.EndDate >= today)
            .Select(c => c.ProfileId)
            .Distinct()
            .ToListAsync(ct);

        foreach (var (profileId, task) in _running)
        {
            if (task.IsCompleted)
            {
                _running.TryRemove(profileId, out _);
            }
        }
        foreach (var profileId in profileIds.Where(id => !_running.ContainsKey(id)))
        {
            _running[profileId] = RunProfileAsync(profileId, ct);
        }
    }

    private async Task RunProfileAsync(Guid profileId, CancellationToken stopping)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            await PublishIfDueAsync(
                profileId,
                scope.ServiceProvider.GetRequiredService<AppDbContext>(),
                scope.ServiceProvider.GetRequiredService<StoryPublisher>(),
                stopping);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Falha ao processar as campanhas do perfil {ProfileId}", profileId);
        }
    }

    private async Task PublishIfDueAsync(Guid profileId, AppDbContext db, StoryPublisher publisher, CancellationToken stopping)
    {
        var now = clock.Now;
        var campaigns = await db.Campaigns
            .Include(c => c.Profile)
            .Include(c => c.Stories).ThenInclude(s => s.Story)
            .Where(c => c.ProfileId == profileId && c.IsEnabled)
            .ToListAsync();
        if (CampaignRules.FindWinner(campaigns, now) is not { } campaign)
        {
            return;
        }

        var history = await SendHistory.LoadAsync(db, profileId);
        if (CampaignRules.FindNextSlot(campaign, history.LastPublished, history.LastAttempt, now) is not { } slot || slot > now)
        {
            return;
        }

        var item = campaign.NextStory();
        var obstacle = publisher.FindObstacle(campaign.Profile)
            ?? (item is null ? "A campanha não tem nenhum story ativo." : null);
        var publication = new Publication
        {
            ProfileId = profileId,
            CampaignId = campaign.Id,
            CampaignName = campaign.Name,
            StoryId = item?.StoryId,
            StoryName = item?.Story.Name,
            PlannedAt = StoreClock.ToUtc(slot),
        };
        if (obstacle is null)
        {
            // Passa a vez antes de enviar: uma imagem com problema não pode travar a campanha nela.
            campaign.AdvancePast(item!);
        }
        else
        {
            publication.Finish(PublicationStatus.Failed, obstacle);
        }

        // O registro vem antes do envio: se o servidor cair no meio, o horário não é publicado de novo.
        db.Publications.Add(publication);
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Outra instância do sistema já assumiu este horário.
            return;
        }
        if (obstacle is not null)
        {
            logger.LogWarning("Campanha {CampaignId} não publicou às {Slot:HH:mm}: {Reason}", campaign.Id, slot, obstacle);
            return;
        }

        await publisher.PublishAsync(campaign.Profile, item!.Story.ImageKey, publication, retryOnFailure: true, stopping);
        if (publication.Status == PublicationStatus.Published)
        {
            await db.CampaignStories
                .Where(s => s.CampaignId == campaign.Id && s.StoryId == item.StoryId)
                .ExecuteUpdateAsync(s => s.SetProperty(x => x.LastPublishedAt, publication.FinishedAt));
        }
    }

    /// <summary>Fecha registros que ficaram em andamento porque o servidor caiu no meio do envio.</summary>
    private async Task CloseInterruptedAsync(AppDbContext db, CancellationToken ct)
    {
        var now = clock.UtcNow;
        var limit = now - InterruptedAfter;
        await db.Publications
            .Where(p => p.Status == PublicationStatus.Publishing && p.StartedAt < limit)
            .ExecuteUpdateAsync(
                p => p.SetProperty(x => x.Status, PublicationStatus.Unconfirmed)
                    .SetProperty(x => x.FinishedAt, now)
                    .SetProperty(x => x.Error, "O sistema parou durante o envio. Confira na conta se o story apareceu."),
                ct);
    }
}
