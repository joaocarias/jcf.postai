using Jcf.PostAI.Core.Data;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Core.Campaigns;

/// <summary>
/// Horários planejados mais recentes do perfil, no fuso da loja, que servem de base para o próximo envio.
/// Os envios avulsos não têm horário planejado e não mexem na agenda das campanhas.
/// </summary>
public record SendHistory(DateTime? LastPublished, DateTime? LastAttempt)
{
    public static async Task<SendHistory> LoadAsync(AppDbContext db, Guid profileId, CancellationToken ct = default)
    {
        var planned = db.Publications.Where(p => p.ProfileId == profileId && p.PlannedAt != null);
        var published = await planned.Where(p => p.Status == PublicationStatus.Published).MaxAsync(p => p.PlannedAt, ct);
        var attempt = await planned.MaxAsync(p => p.PlannedAt, ct);
        return new SendHistory(ToLocal(published), ToLocal(attempt));
    }

    private static DateTime? ToLocal(DateTime? utc) => utc is { } value ? StoreClock.ToLocal(value) : null;
}
