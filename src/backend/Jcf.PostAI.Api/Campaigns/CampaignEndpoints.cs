using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Core.Campaigns;
using Jcf.PostAI.Core.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Campaigns;

/// <param name="IsHeldBack">Saiu há pouco por outra campanha do perfil e espera os outros desta volta.</param>
public record CampaignPostResponse(Guid Id, string Name, bool IsArchived, bool IsNext, bool IsDone, DateTime? LastPublishedAt, bool IsHeldBack);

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
    string? BoardId,
    string? BoardName,
    bool RepeatsPosts,
    bool IsRandomOrder,
    CampaignStatus Status,
    DateTime? NextSendAt,
    IReadOnlyList<CampaignPostResponse> Posts);

/// <param name="ProfileId">Só vale na criação; a campanha não muda de perfil.</param>
/// <param name="BoardId">Pasta que recebe os pins; só no Pinterest.</param>
/// <param name="RepeatsPosts">Recomeça a lista depois do último. No Instagram é sempre assim.</param>
/// <param name="IsRandomOrder">Sorteia o próximo entre os que ainda não saíram na volta.</param>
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
    [Required(ErrorMessage = "Informe a lista."), MaxLength(200, ErrorMessage = "Use no máximo 200 itens.")] Guid[] PostIds,
    [RegularExpression("[0-9]{1,50}", ErrorMessage = "Escolha uma das pastas.")] string? BoardId = null,
    [MaxLength(200, ErrorMessage = "O nome da pasta é longo demais.")] string? BoardName = null,
    bool RepeatsPosts = false,
    bool ConfirmReplace = false,
    bool IsRandomOrder = false);

public record EnableCampaignRequest(bool IsEnabled, bool ConfirmReplace = false);

/// <summary>Cada pessoa só enxerga e altera as campanhas dos próprios perfis; as de outras respondem 404.</summary>
public static class CampaignEndpoints
{
    private const string NoBoardMessage = "Escolha a pasta que vai receber os pins para habilitar a campanha.";

    public static void MapCampaignEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup($"{NetworkRoute.Prefix}/campaigns").WithTags("Campaigns").RequireAuthorization();

        group.MapGet("/", ListAsync);
        group.MapGet("/{id:guid}", GetAsync);
        group.MapPost("/", CreateAsync);
        group.MapPut("/{id:guid}", UpdateAsync);
        group.MapPut("/{id:guid}/enabled", EnableAsync);
        group.MapDelete("/{id:guid}", DeleteAsync);
    }

    private static async Task<List<CampaignResponse>> ListAsync(
        Network network, ClaimsPrincipal principal, AppDbContext db, StoreClock clock, CancellationToken ct)
    {
        var campaigns = await OwnedBy(principal, db, network).AsNoTracking().ToListAsync(ct);
        var now = clock.Now;
        var responses = new List<CampaignResponse>();
        foreach (var sameProfile in campaigns.GroupBy(c => c.ProfileId))
        {
            var history = await SendHistory.LoadAsync(db, sameProfile.Key, clock.UtcNow, ct);
            // A mais recente, que tem prioridade, vem primeiro.
            responses.AddRange(sameProfile
                .OrderByDescending(c => c.CreatedAt)
                .ThenByDescending(c => c.Id)
                .Select(c => ToResponse(c, sameProfile, history, now)));
        }
        return responses;
    }

    private static async Task<Results<Ok<CampaignResponse>, NotFound>> GetAsync(
        Network network, Guid id, ClaimsPrincipal principal, AppDbContext db, StoreClock clock, CancellationToken ct)
    {
        var campaign = await OwnedBy(principal, db, network).AsNoTracking().SingleOrDefaultAsync(c => c.Id == id, ct);
        if (campaign is null)
        {
            return TypedResults.NotFound();
        }
        var sameProfile = await db.Campaigns.AsNoTracking()
            .Include(c => c.Posts).ThenInclude(p => p.Post)
            .Where(c => c.ProfileId == campaign.ProfileId)
            .ToListAsync(ct);
        var history = await SendHistory.LoadAsync(db, campaign.ProfileId, clock.UtcNow, ct);
        return TypedResults.Ok(ToResponse(campaign, sameProfile, history, clock.Now));
    }

    private static async Task<Results<Created, ValidationProblem, ProblemHttpResult>> CreateAsync(
        Network network, CampaignRequest request, ClaimsPrincipal principal, AppDbContext db, StoreClock clock)
    {
        var userId = principal.GetUserId();
        if (!await db.SocialProfiles.AnyAsync(p => p.Id == request.ProfileId && p.UserId == userId && p.Network == network))
        {
            return Invalid(nameof(request.ProfileId), "Escolha um dos seus perfis.");
        }

        var campaign = new Campaign { ProfileId = request.ProfileId, Name = request.Name, CreatedAt = clock.UtcNow };
        if (await ApplyAsync(campaign, network, request, userId, db, clock) is { } problem)
        {
            return problem;
        }
        if (!request.ConfirmReplace && await FindReplacedAsync(campaign, db, clock) is { Count: > 0 } replaced)
        {
            return ReplaceWarning(replaced);
        }

        db.Campaigns.Add(campaign);
        await db.SaveChangesAsync();
        return TypedResults.Created($"/api/{network}/campaigns/{campaign.Id}".ToLowerInvariant());
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem, ProblemHttpResult>> UpdateAsync(
        Network network, Guid id, CampaignRequest request, ClaimsPrincipal principal, AppDbContext db, StoreClock clock)
    {
        var campaign = await OwnedBy(principal, db, network).SingleOrDefaultAsync(c => c.Id == id);
        if (campaign is null)
        {
            return TypedResults.NotFound();
        }

        // Só avisa sobre as campanhas que passam a ser substituídas com esta edição.
        var alreadyReplaced = (await FindReplacedAsync(campaign, db, clock)).Select(c => c.Id).ToHashSet();
        if (await ApplyAsync(campaign, network, request, principal.GetUserId(), db, clock) is { } problem)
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
        Network network, Guid id, EnableCampaignRequest request, ClaimsPrincipal principal, AppDbContext db, StoreClock clock)
    {
        var campaign = await OwnedBy(principal, db, network).SingleOrDefaultAsync(c => c.Id == id);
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
            if (campaign.IsCompleted)
            {
                return Refused($"Todos os {network.PostsWord()} desta campanha já foram publicados. Adicione outros ou marque a repetição para habilitar.");
            }
            if (campaign.NextPost() is null)
            {
                return Refused(NoPostMessage(network));
            }
            if (network == Network.Pinterest && campaign.BoardId is null)
            {
                return Refused(NoBoardMessage);
            }
            if (!request.ConfirmReplace && await FindReplacedAsync(campaign, db, clock) is { Count: > 0 } replaced)
            {
                return ReplaceWarning(replaced);
            }
        }

        await db.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound>> DeleteAsync(
        Network network, Guid id, ClaimsPrincipal principal, AppDbContext db)
    {
        var userId = principal.GetUserId();
        var deleted = await db.Campaigns.Where(c => c.Id == id && c.Profile.UserId == userId && c.Profile.Network == network).ExecuteDeleteAsync();
        return deleted == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }

    private static async Task<ValidationProblem?> ApplyAsync(
        Campaign campaign, Network network, CampaignRequest request, Guid userId, AppDbContext db, StoreClock clock)
    {
        // Uma campanha encerrada ainda pode ter o nome e a lista corrigidos, sem mexer na data nem habilitar.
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

        var postIds = request.PostIds.Distinct().ToList();
        var posts = await db.Posts.Where(p => p.UserId == userId && p.Network == network && postIds.Contains(p.Id)).ToListAsync();
        if (posts.Count != postIds.Count)
        {
            return Invalid(nameof(request.PostIds), $"Um dos {network.PostsWord()} não existe mais. Recarregue a página.");
        }
        if (request.IsEnabled && posts.All(p => p.IsArchived))
        {
            return Invalid(nameof(request.PostIds), NoPostMessage(network));
        }

        // O formulário envia a pasta vazia quando nenhuma foi escolhida.
        var boardId = network == Network.Pinterest && !string.IsNullOrEmpty(request.BoardId) ? request.BoardId : null;
        if (request.IsEnabled && network == Network.Pinterest && boardId is null)
        {
            return Invalid(nameof(request.BoardId), NoBoardMessage);
        }

        campaign.Name = request.Name.Trim();
        campaign.StartDate = request.StartDate;
        campaign.EndDate = request.EndDate;
        campaign.StartTime = startTime;
        campaign.EndTime = endTime;
        campaign.IntervalHours = request.IntervalHours;
        campaign.IsEnabled = request.IsEnabled;
        campaign.BoardId = boardId;
        campaign.BoardName = boardId is null ? null : request.BoardName?.Trim();
        campaign.RepeatsPosts = network == Network.Instagram || request.RepeatsPosts;
        campaign.SetPosts(postIds);
        campaign.SetRandomOrder(request.IsRandomOrder);
        return null;
    }

    private static async Task<List<Campaign>> FindReplacedAsync(Campaign campaign, AppDbContext db, StoreClock clock)
    {
        var others = await db.Campaigns.AsNoTracking()
            .Include(c => c.Posts).ThenInclude(p => p.Post)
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

    private static string NoPostMessage(Network network) =>
        $"Adicione pelo menos um {network.PostWord()} para habilitar a campanha.";

    private static IQueryable<Campaign> OwnedBy(ClaimsPrincipal principal, AppDbContext db, Network network)
    {
        var userId = principal.GetUserId();
        return db.Campaigns
            .Include(c => c.Profile)
            .Include(c => c.Posts).ThenInclude(p => p.Post)
            .Where(c => c.Profile.UserId == userId && c.Profile.Network == network);
    }

    private static CampaignResponse ToResponse(Campaign campaign, IEnumerable<Campaign> sameProfile, SendHistory history, DateTime now)
    {
        var status = CampaignRules.GetStatus(campaign, sameProfile, now);
        var nextSlot = status == CampaignStatus.Active
            ? CampaignRules.FindNextSlot(campaign, history.LastPublished, history.LastAttempt, now)
            : null;
        var recent = history.RecentElsewhere(campaign.Id);
        var next = campaign.NextPost(recent);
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
            campaign.BoardId,
            campaign.BoardName,
            campaign.RepeatsPosts,
            campaign.IsRandomOrder,
            status,
            nextSlot is { } slot ? StoreClock.ToUtc(slot) : null,
            [.. campaign.Posts.OrderBy(p => p.Position).Select(p =>
                new CampaignPostResponse(
                    p.PostId, p.Post.Name, p.Post.IsArchived, p == next, p.IsDone, p.LastPublishedAt,
                    p != next && !(campaign.IsRandomOrder && p.IsDone) && (p.IsDeferred || recent.Contains(p.PostId))))]);
    }

    private static ValidationProblem Invalid(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });
}
