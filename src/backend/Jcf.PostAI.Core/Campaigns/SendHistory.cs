using Jcf.PostAI.Core.Data;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Core.Campaigns;

/// <summary>
/// Horários planejados mais recentes do perfil, no fuso da loja, que servem de base para o próximo envio.
/// Os envios avulsos não têm horário planejado e não mexem na agenda das campanhas.
/// </summary>
public record SendHistory(DateTime? LastPublished, DateTime? LastAttempt, IReadOnlyList<(Guid? CampaignId, Guid PostId)> Recent)
{
    /// <summary>Tempo em que um story fica no perfil; quem saiu nesse período espera os outros em outra campanha.</summary>
    public static readonly TimeSpan RecentWindow = TimeSpan.FromHours(24);

    /// <summary>Posts que o perfil publicou nas últimas 24 horas, por outras campanhas ou por envio avulso.</summary>
    public IReadOnlySet<Guid> RecentElsewhere(Guid campaignId) =>
        Recent.Where(r => r.CampaignId != campaignId).Select(r => r.PostId).ToHashSet();

    public static async Task<SendHistory> LoadAsync(AppDbContext db, Guid profileId, DateTime nowUtc, CancellationToken ct = default)
    {
        var since = nowUtc - RecentWindow;
        // Só a falha certa fica de fora: o que ficou sem confirmação pode estar no perfil.
        var recent = await db.Publications
            .Where(p => p.ProfileId == profileId && p.PostId != null && p.StartedAt >= since && p.Status != PublicationStatus.Failed)
            .Select(p => new { p.CampaignId, PostId = p.PostId!.Value })
            .ToListAsync(ct);
        var planned = db.Publications.Where(p => p.ProfileId == profileId && p.PlannedAt != null);
        var published = await planned.Where(p => p.Status == PublicationStatus.Published).MaxAsync(p => p.PlannedAt, ct);
        var attempt = await planned.MaxAsync(p => p.PlannedAt, ct);
        return new SendHistory(ToLocal(published), ToLocal(attempt), [.. recent.Select(r => (r.CampaignId, r.PostId))]);
    }

    private static DateTime? ToLocal(DateTime? utc) => utc is { } value ? StoreClock.ToLocal(value) : null;
}
