using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Core.Campaigns;
using Jcf.PostAI.Core.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Campaigns;

public record CampaignStoryResponse(Guid Id, string Name, bool IsArchived, bool IsNext, DateTime? LastPublishedAt);

/// <param name="NextSendAt">Só na campanha ativa, quando ainda há envio hoje.</param>
public record CampaignResponse(
    Guid Id,
    Guid ProfileId,
    string ProfileUsername,
    string Name,
    DateOnly StartDate,
    DateOnly EndDate,
    TimeOnly StartTime,
    TimeOnly EndTime,
    int IntervalHours,
    bool IsEnabled,
    CampaignStatus Status,
    DateTime? NextSendAt,
    IReadOnlyList<CampaignStoryResponse> Stories);

/// <param name="ProfileId">Só vale na criação; a campanha não muda de perfil.</param>
/// <param name="ConfirmReplace">Confirma que a campanha pode deixar outras em espera.</param>
public record CampaignRequest(
    Guid ProfileId,
    [Required(ErrorMessage = "Informe o nome."), MaxLength(100, ErrorMessage = "Use no máximo 100 caracteres.")] string Name,
    DateOnly StartDate,
    DateOnly EndDate,
    TimeOnly StartTime,
    TimeOnly EndTime,
    [Range(1, 10, ErrorMessage = "Escolha um intervalo de 1 a 10 horas.")] int IntervalHours,
    bool IsEnabled,
    [Required(ErrorMessage = "Informe a lista de stories."), MaxLength(200, ErrorMessage = "Use no máximo 200 stories.")] Guid[] StoryIds,
    bool ConfirmReplace = false);

public record EnableCampaignRequest(bool IsEnabled, bool ConfirmReplace = false);

/// <summary>Cada pessoa só enxerga e altera as campanhas dos próprios perfis; as de outras respondem 404.</summary>
public static class CampaignEndpoints
{
    private const string NoStoryMessage = "Adicione pelo menos um story para habilitar a campanha.";

    public static void MapCampaignEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/campaigns").WithTags("Campaigns").RequireAuthorization();

        group.MapGet("/", ListAsync);
        group.MapGet("/{id:guid}", GetAsync);
        group.MapPost("/", CreateAsync);
        group.MapPut("/{id:guid}", UpdateAsync);
        group.MapPut("/{id:guid}/enabled", EnableAsync);
        group.MapDelete("/{id:guid}", DeleteAsync);
    }

    private static async Task<List<CampaignResponse>> ListAsync(
        ClaimsPrincipal principal, AppDbContext db, StoreClock clock, CancellationToken ct)
    {
        var campaigns = await OwnedBy(principal, db).AsNoTracking().ToListAsync(ct);
        var now = clock.Now;
        var responses = new List<CampaignResponse>();
        foreach (var sameProfile in campaigns.GroupBy(c => c.ProfileId))
        {
            var history = await SendHistory.LoadAsync(db, sameProfile.Key, ct);
            // A mais recente, que tem prioridade, vem primeiro.
            responses.AddRange(sameProfile
                .OrderByDescending(c => c.CreatedAt)
                .ThenByDescending(c => c.Id)
                .Select(c => ToResponse(c, sameProfile, history, now)));
        }
        return responses;
    }

    private static async Task<Results<Ok<CampaignResponse>, NotFound>> GetAsync(
        Guid id, ClaimsPrincipal principal, AppDbContext db, StoreClock clock, CancellationToken ct)
    {
        var campaign = await OwnedBy(principal, db).AsNoTracking().SingleOrDefaultAsync(c => c.Id == id, ct);
        if (campaign is null)
        {
            return TypedResults.NotFound();
        }
        var sameProfile = await db.Campaigns.AsNoTracking().Where(c => c.ProfileId == campaign.ProfileId).ToListAsync(ct);
        var history = await SendHistory.LoadAsync(db, campaign.ProfileId, ct);
        return TypedResults.Ok(ToResponse(campaign, sameProfile, history, clock.Now));
    }

    private static async Task<Results<Created, ValidationProblem, ProblemHttpResult>> CreateAsync(
        CampaignRequest request, ClaimsPrincipal principal, AppDbContext db, StoreClock clock)
    {
        var userId = principal.GetUserId();
        if (!await db.InstagramProfiles.AnyAsync(p => p.Id == request.ProfileId && p.UserId == userId))
        {
            return Invalid(nameof(request.ProfileId), "Escolha um dos seus perfis.");
        }

        var campaign = new Campaign { ProfileId = request.ProfileId, Name = request.Name, CreatedAt = clock.UtcNow };
        if (await ApplyAsync(campaign, request, userId, db, clock) is { } problem)
        {
            return problem;
        }
        if (!request.ConfirmReplace && await FindReplacedAsync(campaign, db, clock) is { Count: > 0 } replaced)
        {
            return ReplaceWarning(replaced);
        }

        db.Campaigns.Add(campaign);
        await db.SaveChangesAsync();
        return TypedResults.Created($"/api/campaigns/{campaign.Id}");
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem, ProblemHttpResult>> UpdateAsync(
        Guid id, CampaignRequest request, ClaimsPrincipal principal, AppDbContext db, StoreClock clock)
    {
        var campaign = await OwnedBy(principal, db).SingleOrDefaultAsync(c => c.Id == id);
        if (campaign is null)
        {
            return TypedResults.NotFound();
        }

        // Só avisa sobre as campanhas que passam a ser substituídas com esta edição.
        var alreadyReplaced = (await FindReplacedAsync(campaign, db, clock)).Select(c => c.Id).ToHashSet();
        if (await ApplyAsync(campaign, request, principal.GetUserId(), db, clock) is { } problem)
        {
            return problem;
        }
        if (!request.ConfirmReplace)
        {
            var replaced = await FindReplacedAsync(campaign, db, clock);
            replaced.RemoveAll(c => alreadyReplaced.Contains(c.Id));
            if (replaced.Count > 0)
            {
                return ReplaceWarning(replaced);
            }
        }

        await db.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound, ProblemHttpResult>> EnableAsync(
        Guid id, EnableCampaignRequest request, ClaimsPrincipal principal, AppDbContext db, StoreClock clock)
    {
        var campaign = await OwnedBy(principal, db).SingleOrDefaultAsync(c => c.Id == id);
        if (campaign is null)
        {
            return TypedResults.NotFound();
        }

        var isEnabling = request.IsEnabled && !campaign.IsEnabled;
        campaign.IsEnabled = request.IsEnabled;
        if (isEnabling)
        {
            if (campaign.EndDate < clock.Today)
            {
                return Refused("O período desta campanha já terminou. Edite a data de fim para habilitar.");
            }
            if (campaign.NextStory() is null)
            {
                return Refused(NoStoryMessage);
            }
            if (!request.ConfirmReplace && await FindReplacedAsync(campaign, db, clock) is { Count: > 0 } replaced)
            {
                return ReplaceWarning(replaced);
            }
        }

        await db.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound>> DeleteAsync(Guid id, ClaimsPrincipal principal, AppDbContext db)
    {
        var userId = principal.GetUserId();
        var deleted = await db.Campaigns.Where(c => c.Id == id && c.Profile.UserId == userId).ExecuteDeleteAsync();
        return deleted == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }

    private static async Task<ValidationProblem?> ApplyAsync(
        Campaign campaign, CampaignRequest request, Guid userId, AppDbContext db, StoreClock clock)
    {
        // Uma campanha encerrada ainda pode ter o nome e os stories corrigidos, sem mexer na data nem habilitar.
        if (request.EndDate < clock.Today && (request.EndDate != campaign.EndDate || (request.IsEnabled && !campaign.IsEnabled)))
        {
            return Invalid(nameof(request.EndDate), "A data de fim não pode estar no passado.");
        }
        if (request.EndDate < request.StartDate)
        {
            return Invalid(nameof(request.EndDate), "A data de fim precisa ser igual ou posterior à de início.");
        }

        // Os horários valem por minuto.
        var startTime = new TimeOnly(request.StartTime.Hour, request.StartTime.Minute);
        var endTime = new TimeOnly(request.EndTime.Hour, request.EndTime.Minute);
        if (endTime <= startTime)
        {
            return Invalid(nameof(request.EndTime), "O horário de fim precisa ser maior que o de início, no mesmo dia.");
        }

        var storyIds = request.StoryIds.Distinct().ToList();
        var stories = await db.Stories.Where(s => s.UserId == userId && storyIds.Contains(s.Id)).ToListAsync();
        if (stories.Count != storyIds.Count)
        {
            return Invalid(nameof(request.StoryIds), "Um dos stories não existe mais. Recarregue a página.");
        }
        if (request.IsEnabled && stories.All(s => s.IsArchived))
        {
            return Invalid(nameof(request.StoryIds), NoStoryMessage);
        }

        campaign.Name = request.Name.Trim();
        campaign.StartDate = request.StartDate;
        campaign.EndDate = request.EndDate;
        campaign.StartTime = startTime;
        campaign.EndTime = endTime;
        campaign.IntervalHours = request.IntervalHours;
        campaign.IsEnabled = request.IsEnabled;
        campaign.SetStories(storyIds);
        return null;
    }

    private static async Task<List<Campaign>> FindReplacedAsync(Campaign campaign, AppDbContext db, StoreClock clock)
    {
        var others = await db.Campaigns.AsNoTracking()
            .Where(c => c.ProfileId == campaign.ProfileId && c.Id != campaign.Id)
            .ToListAsync();
        return [.. CampaignRules.FindReplaced(campaign, others, clock.Today)];
    }

    /// <summary>O 409 é usado só para este aviso: a tela pede confirmação e repete o pedido com ConfirmReplace.</summary>
    private static ProblemHttpResult ReplaceWarning(List<Campaign> replaced) => TypedResults.Problem(
        replaced.Count == 1
            ? $"Esta campanha vai substituir a campanha {replaced[0].Name}, que ficará Em espera enquanto os horários coincidirem."
            : $"Esta campanha vai substituir as campanhas {string.Join(", ", replaced.Select(c => c.Name))}, que ficarão Em espera enquanto os horários coincidirem.",
        statusCode: StatusCodes.Status409Conflict);

    private static ProblemHttpResult Refused(string message) =>
        TypedResults.Problem(message, statusCode: StatusCodes.Status422UnprocessableEntity);

    private static IQueryable<Campaign> OwnedBy(ClaimsPrincipal principal, AppDbContext db)
    {
        var userId = principal.GetUserId();
        return db.Campaigns
            .Include(c => c.Profile)
            .Include(c => c.Stories).ThenInclude(s => s.Story)
            .Where(c => c.Profile.UserId == userId);
    }

    private static CampaignResponse ToResponse(Campaign campaign, IEnumerable<Campaign> sameProfile, SendHistory history, DateTime now)
    {
        var status = CampaignRules.GetStatus(campaign, sameProfile, now);
        var nextSlot = status == CampaignStatus.Active
            ? CampaignRules.FindNextSlot(campaign, history.LastPublished, history.LastAttempt, now)
            : null;
        var next = campaign.NextStory();
        return new CampaignResponse(
            campaign.Id,
            campaign.ProfileId,
            campaign.Profile.Username,
            campaign.Name,
            campaign.StartDate,
            campaign.EndDate,
            campaign.StartTime,
            campaign.EndTime,
            campaign.IntervalHours,
            campaign.IsEnabled,
            status,
            nextSlot is { } slot ? StoreClock.ToUtc(slot) : null,
            [.. campaign.Stories.OrderBy(s => s.Position).Select(s =>
                new CampaignStoryResponse(s.StoryId, s.Story.Name, s.Story.IsArchived, s == next, s.LastPublishedAt))]);
    }

    private static ValidationProblem Invalid(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });
}
