using System.Security.Cryptography;
using Amazon.Runtime;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Storage;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Jcf.PostAI.Core.Instagram;

/// <summary>Publica no Instagram uma imagem que já está no bucket e anota o resultado no registro do envio.</summary>
public class StoryPublisher(
    AppDbContext db, InstagramClient instagram, TokenProtector protector, MediaStorage storage, ILogger<StoryPublisher> logger)
{
    private static readonly TimeSpan ImageUrlDuration = TimeSpan.FromMinutes(15);

    // O token do login do Instagram vale 60 dias; renovar com folga mantém ativa a conta que publica de vez em quando.
    private static readonly TimeSpan TokenRefreshAge = TimeSpan.FromDays(7);

    private static readonly TimeSpan RetryDelay = TimeSpan.FromMinutes(1);

    /// <summary>Motivo que impede qualquer envio para o perfil, ou nulo se ele pode publicar.</summary>
    public string? FindObstacle(InstagramProfile profile)
    {
        if (profile.InstagramUserId is null || profile.EncryptedToken is null)
        {
            return "A conta do Instagram não está conectada. Adicione o token de acesso no perfil.";
        }
        return storage.IsConfigured ? null : MediaStorage.NotConfiguredMessage;
    }

    /// <param name="publication">Registro já gravado. O resultado é salvo nele, inclusive em caso de falha.</param>
    /// <param name="retryOnFailure">Tenta mais uma vez, um minuto depois, se o envio de uma campanha falhar.</param>
    /// <param name="stopping">Desiste da nova tentativa se o sistema estiver parando. Um envio em andamento termina.</param>
    public async Task PublishAsync(
        InstagramProfile profile, string imageKey, Publication publication, bool retryOnFailure = false, CancellationToken stopping = default)
    {
        try
        {
            var token = await GetFreshTokenAsync(profile);
            if (await HasReachedLimitAsync(profile, token))
            {
                publication.Finish(PublicationStatus.Failed, "A conta atingiu o limite de publicações do Instagram em 24 horas.");
            }
            else
            {
                try
                {
                    await SendAsync(profile, token, imageKey);
                }
                // Sem confirmação, o story pode ter saído, e repetir o publicaria duas vezes.
                catch (InstagramException ex) when (retryOnFailure && !ex.IsInvalidToken && !ex.IsUnconfirmed)
                {
                    logger.LogWarning(ex, "Falha ao publicar story do perfil {ProfileId}; nova tentativa em {Delay}", profile.Id, RetryDelay);
                    await Task.Delay(RetryDelay, stopping).ConfigureAwait(ConfigureAwaitOptions.SuppressThrowing);
                    if (stopping.IsCancellationRequested || !await CanStillPublishAsync(publication))
                    {
                        throw;
                    }
                    await SendAsync(profile, token, imageKey);
                }
                publication.Finish(PublicationStatus.Published);
            }
        }
        catch (InstagramException ex)
        {
            logger.LogWarning(ex, "Falha ao publicar story do perfil {ProfileId}", profile.Id);
            if (ex.IsInvalidToken)
            {
                profile.Disconnect();
            }
            publication.Finish(ex.IsUnconfirmed ? PublicationStatus.Unconfirmed : PublicationStatus.Failed, ex.Message);
        }
        catch (CryptographicException ex)
        {
            logger.LogError(ex, "Token do perfil {ProfileId} não pôde ser lido; Instagram:TokenKey mudou?", profile.Id);
            profile.Disconnect();
            publication.Finish(PublicationStatus.Failed, "A conexão com o Instagram não pôde ser lida. Conecte a conta outra vez.");
        }
        catch (AmazonClientException ex)
        {
            logger.LogError(ex, "Falha ao gerar o link da imagem {Key}", imageKey);
            publication.Finish(PublicationStatus.Failed, "Não foi possível ler a imagem no armazenamento.");
        }

        await db.SaveChangesAsync();
        logger.LogInformation("Envio {PublicationId} do perfil {ProfileId}: {Status}", publication.Id, profile.Id, publication.Status);
    }

    private async Task SendAsync(InstagramProfile profile, string token, string imageKey)
    {
        var url = await storage.GetTemporaryUrlAsync(imageKey, ImageUrlDuration);
        await instagram.PublishImageStoryAsync(profile.InstagramUserId!, token, url);
    }

    /// <summary>Durante a espera, o admin pode ter pausado os envios, ou a pessoa, desabilitado a campanha.</summary>
    private async Task<bool> CanStillPublishAsync(Publication publication) =>
        !await db.PublishingSettings.AnyAsync(s => s.IsPaused)
        && await db.Campaigns.AnyAsync(c => c.Id == publication.CampaignId && c.IsEnabled);

    private async Task<bool> HasReachedLimitAsync(InstagramProfile profile, string token)
    {
        try
        {
            return await instagram.HasReachedLimitAsync(profile.InstagramUserId!, token);
        }
        catch (InstagramException ex) when (!ex.IsInvalidToken)
        {
            // Sem essa resposta, o próprio Instagram recusa a publicação se o limite tiver acabado.
            logger.LogWarning(ex, "Falha ao consultar o limite de publicações do perfil {ProfileId}", profile.Id);
            return false;
        }
    }

    private async Task<string> GetFreshTokenAsync(InstagramProfile profile)
    {
        var token = protector.Unprotect(profile.EncryptedToken!);
        if (!InstagramClient.CanRefresh(token) || DateTime.UtcNow - profile.TokenUpdatedAt < TokenRefreshAge)
        {
            return token;
        }

        try
        {
            token = await instagram.RefreshTokenAsync(token);
            profile.Connect(profile.InstagramUserId!, protector.Protect(token));
            await db.SaveChangesAsync();
        }
        catch (InstagramException ex) when (!ex.IsInvalidToken)
        {
            // O token atual ainda pode valer; a renovação é tentada de novo no próximo envio.
            logger.LogWarning(ex, "Falha ao renovar o token do perfil {ProfileId}", profile.Id);
        }
        return token;
    }
}
