using System.Text.Json.Serialization;
using Jcf.PostAI.Core.Data;

namespace Jcf.PostAI.Core.Campaigns;

[JsonConverter(typeof(JsonStringEnumConverter<CampaignStatus>))]
public enum CampaignStatus
{
    Ended,
    Disabled,

    /// <summary>Publicou a lista inteira e não recomeça.</summary>
    Completed,

    Scheduled,
    OutsideHours,
    Waiting,
    Active,
}

/// <summary>Regras que decidem qual campanha publica e quando. Todos os horários estão no fuso da loja.</summary>
public static class CampaignRules
{
    /// <summary>Atraso que ainda mantém o horário planejado; depois dele, o envio sai na hora e a agenda recomeça dali.</summary>
    public static readonly TimeSpan Tolerance = TimeSpan.FromMinutes(15);

    /// <param name="sameProfile">Campanhas do mesmo perfil; pode incluir a própria.</param>
    public static CampaignStatus GetStatus(Campaign campaign, IEnumerable<Campaign> sameProfile, DateTime now)
    {
        var today = DateOnly.FromDateTime(now);
        if (today > campaign.EndDate) return CampaignStatus.Ended;
        if (!campaign.IsEnabled) return CampaignStatus.Disabled;
        if (campaign.IsCompleted) return CampaignStatus.Completed;
        if (today < campaign.StartDate) return CampaignStatus.Scheduled;
        if (!IsOpen(campaign, now)) return CampaignStatus.OutsideHours;
        return sameProfile.Any(other => IsOpen(other, now) && IsNewer(other, campaign))
            ? CampaignStatus.Waiting
            : CampaignStatus.Active;
    }

    /// <summary>A campanha que publica neste momento, ou nulo se nenhuma está no período e no horário.</summary>
    public static Campaign? FindWinner(IEnumerable<Campaign> sameProfile, DateTime now) =>
        sameProfile.Where(c => IsOpen(c, now)).OrderByDescending(c => c.CreatedAt).ThenByDescending(c => c.Id).FirstOrDefault();

    /// <summary>
    /// Próximo horário da campanha vencedora hoje; se já passou, o envio é devido agora. Um horário perdido,
    /// com o computador desligado por exemplo, sai assim que o worker voltar, uma vez só, e os seguintes
    /// contam o intervalo a partir dele.
    /// </summary>
    /// <param name="lastPublished">Horário planejado da última publicação da conta, de qualquer campanha.</param>
    /// <param name="lastAttempt">Último horário planejado que já foi tentado, com ou sem sucesso.</param>
    public static DateTime? FindNextSlot(Campaign winner, DateTime? lastPublished, DateTime? lastAttempt, DateTime now)
    {
        var interval = TimeSpan.FromHours(winner.IntervalHours);
        var slot = now.Date + winner.StartTime.ToTimeSpan();
        if (lastPublished is { } last && last + interval > slot)
        {
            slot = last + interval;
        }
        while (slot <= lastAttempt)
        {
            slot += interval;
        }
        if (slot < now - Tolerance)
        {
            slot = new DateTime(now.Year, now.Month, now.Day, now.Hour, now.Minute, 0, now.Kind);
        }
        return slot <= now.Date + winner.EndTime.ToTimeSpan() ? slot : null;
    }

    /// <summary>Campanhas mais antigas que ficam em espera quando os horários coincidem com os desta.</summary>
    public static IEnumerable<Campaign> FindReplaced(Campaign campaign, IEnumerable<Campaign> sameProfile, DateOnly today) =>
        !campaign.IsEnabled || campaign.EndDate < today
            ? []
            : sameProfile.Where(other =>
                other.IsEnabled && !other.IsCompleted && other.EndDate >= today && IsNewer(campaign, other)
                && other.StartDate <= campaign.EndDate && campaign.StartDate <= other.EndDate
                && other.StartTime <= campaign.EndTime && campaign.StartTime <= other.EndTime);

    private static bool IsOpen(Campaign campaign, DateTime now)
    {
        var today = DateOnly.FromDateTime(now);
        // O minuto final é inclusivo: uma janela até 21:00 ainda vale às 21:00:59.
        var minute = new TimeOnly(now.Hour, now.Minute);
        return campaign.IsEnabled
            && !campaign.IsCompleted
            && campaign.StartDate <= today && today <= campaign.EndDate
            && campaign.StartTime <= minute && minute <= campaign.EndTime;
    }

    private static bool IsNewer(Campaign a, Campaign b) =>
        a.Id != b.Id && (a.CreatedAt, a.Id).CompareTo((b.CreatedAt, b.Id)) > 0;
}
