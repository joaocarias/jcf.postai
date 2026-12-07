using System.Security.Claims;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Core.Campaigns;
using Jcf.PostAI.Core.Data;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Publications;

/// <param name="PlannedAt">Horário previsto pela campanha; nulo em envio avulso.</param>
public record PublicationResponse(
    Guid Id,
    string ProfileUsername,
    string? CampaignName,
    string? PostName,
    DateTime? PlannedAt,
    DateTime StartedAt,
    DateTime? FinishedAt,
    PublicationStatus Status,
    string? Error,
    string? ExternalId);

public record PublishingState(bool IsPaused);

/// <summary>Histórico de envios, que cada pessoa vê só dos próprios perfis, e pausa geral.</summary>
public static class PublicationEndpoints
{
    private const int PageSize = 50;

    public static void MapPublicationEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api").WithTags("Publications").RequireAuthorization();

        app.MapGet($"{NetworkRoute.Prefix}/publications", ListAsync).WithTags("Publications").RequireAuthorization();
        group.MapGet("/publishing", async (AppDbContext db, CancellationToken ct) =>
            new PublishingState(await db.PublishingSettings.AnyAsync(s => s.IsPaused, ct)));
        group.MapPut("/admin/publishing", async (PublishingState request, AppDbContext db) =>
        {
            await db.PublishingSettings.ExecuteUpdateAsync(s => s.SetProperty(x => x.IsPaused, request.IsPaused));
            return TypedResults.NoContent();
        }).RequireAuthorization(policy => policy.RequireRole(RoleNames.Admin));
    }

    /// <param name="date">Dia do envio, no fuso da loja; nulo traz todos.</param>
    /// <param name="before">StartedAt do último item da página anterior; a lista vai do mais recente ao mais antigo.</param>
    private static Task<List<PublicationResponse>> ListAsync(
        Network network, DateOnly? date, DateTimeOffset? before, ClaimsPrincipal principal, AppDbContext db, CancellationToken ct)
    {
        var userId = principal.GetUserId();
        var limit = before?.UtcDateTime;
        var publications = db.Publications
            .Where(p => p.Profile.UserId == userId && p.Profile.Network == network && (limit == null || p.StartedAt < limit));
        if (date is { } day)
        {
            var start = StoreClock.ToUtc(day.ToDateTime(TimeOnly.MinValue));
            var end = StoreClock.ToUtc(day.ToDateTime(TimeOnly.MaxValue));
            // O mesmo horário que aparece na tela: o previsto ou, em envio avulso, o do envio.
            publications = publications.Where(p => (p.PlannedAt ?? p.StartedAt) >= start && (p.PlannedAt ?? p.StartedAt) <= end);
        }
        return publications
            .OrderByDescending(p => p.StartedAt)
            .Take(PageSize)
            .Select(p => new PublicationResponse(
                p.Id, p.Profile.Username, p.CampaignName, p.PostName, p.PlannedAt, p.StartedAt, p.FinishedAt, p.Status, p.Error, p.ExternalId))
            .ToListAsync(ct);
    }
}
