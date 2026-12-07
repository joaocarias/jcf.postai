using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Amazon.Runtime;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Core.Campaigns;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Api.Storage;
using Jcf.PostAI.Core.Storage;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Stories;

/// <param name="CurrentCampaigns">Campanhas habilitadas e dentro do período que usam o story.</param>
public record StoryResponse(Guid Id, string Name, bool IsArchived, DateTime CreatedAt, IEnumerable<string> CurrentCampaigns);

public record StoryRequest(
    [Required(ErrorMessage = "Informe o nome."), MaxLength(100, ErrorMessage = "Use no máximo 100 caracteres.")] string Name,
    bool IsArchived);

/// <summary>Stories usados pelas campanhas. Cada pessoa só enxerga e altera os próprios.</summary>
public static class StoryEndpoints
{
    private static readonly TimeSpan ImageUrlDuration = TimeSpan.FromMinutes(15);

    public static void MapStoryEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/stories").WithTags("Stories").RequireAuthorization();

        group.MapGet("/", ListAsync);
        group.MapGet("/{id:guid}/image", GetImageAsync);
        // Sem token antifalsificação: o cookie de sessão é SameSite=Strict e não acompanha envios de outros sites.
        group.MapPost("/", CreateAsync).DisableAntiforgery();
        group.MapPut("/{id:guid}", UpdateAsync);
        group.MapPut("/{id:guid}/image", ReplaceImageAsync).DisableAntiforgery();
    }

    private static Task<List<StoryResponse>> ListAsync(
        ClaimsPrincipal principal, AppDbContext db, StoreClock clock, CancellationToken ct)
    {
        var today = clock.Today;
        return OwnedBy(principal, db)
            .OrderByDescending(s => s.CreatedAt)
            .Select(s => new StoryResponse(
                s.Id,
                s.Name,
                s.IsArchived,
                s.CreatedAt,
                db.Campaigns
                    .Where(c => c.IsEnabled && c.StartDate <= today && c.EndDate >= today && c.Stories.Any(x => x.StoryId == s.Id))
                    .Select(c => c.Name)
                    .ToList()))
            .ToListAsync(ct);
    }

    private static async Task<Results<RedirectHttpResult, NotFound>> GetImageAsync(
        Guid id, ClaimsPrincipal principal, AppDbContext db, MediaStorage storage, CancellationToken ct)
    {
        var key = await OwnedBy(principal, db).Where(s => s.Id == id).Select(s => s.ImageKey).SingleOrDefaultAsync(ct);
        return key is null || !storage.IsConfigured
            ? TypedResults.NotFound()
            : TypedResults.Redirect(await storage.GetTemporaryUrlAsync(key, ImageUrlDuration));
    }

    private static async Task<Results<Created, ValidationProblem, ProblemHttpResult>> CreateAsync(
        IFormFile image,
        [FromForm, Required(ErrorMessage = "Informe o nome."), MaxLength(100, ErrorMessage = "Use no máximo 100 caracteres.")] string name,
        ClaimsPrincipal principal,
        AppDbContext db,
        MediaStorage storage,
        ILogger<Story> logger)
    {
        if (await JpegUpload.FindProblemAsync(image) is { } problem)
        {
            return InvalidImage(problem);
        }

        var story = new Story { UserId = principal.GetUserId(), Name = name.Trim(), ImageKey = NewKey() };
        if (await UploadAsync(story.ImageKey, image, storage, logger) is { } failure)
        {
            return failure;
        }
        db.Stories.Add(story);
        await db.SaveChangesAsync();
        return TypedResults.Created($"/api/stories/{story.Id}");
    }

    private static async Task<Results<NoContent, NotFound>> UpdateAsync(
        Guid id, StoryRequest request, ClaimsPrincipal principal, AppDbContext db)
    {
        var story = await OwnedBy(principal, db).SingleOrDefaultAsync(s => s.Id == id);
        if (story is null)
        {
            return TypedResults.NotFound();
        }
        story.Name = request.Name.Trim();
        story.IsArchived = request.IsArchived;
        await db.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem, ProblemHttpResult>> ReplaceImageAsync(
        Guid id, IFormFile image, ClaimsPrincipal principal, AppDbContext db, MediaStorage storage, ILogger<Story> logger)
    {
        var story = await OwnedBy(principal, db).SingleOrDefaultAsync(s => s.Id == id);
        if (story is null)
        {
            return TypedResults.NotFound();
        }
        if (await JpegUpload.FindProblemAsync(image) is { } problem)
        {
            return InvalidImage(problem);
        }

        var oldKey = story.ImageKey;
        story.ImageKey = NewKey();
        if (await UploadAsync(story.ImageKey, image, storage, logger) is { } failure)
        {
            return failure;
        }
        await db.SaveChangesAsync();
        await storage.TryDeleteAsync(oldKey);
        return TypedResults.NoContent();
    }

    /// <returns>A falha, ou nulo se a imagem foi guardada.</returns>
    private static async Task<ProblemHttpResult?> UploadAsync(string key, IFormFile image, MediaStorage storage, ILogger logger)
    {
        if (!storage.IsConfigured)
        {
            return TypedResults.Problem(MediaStorage.NotConfiguredMessage, statusCode: StatusCodes.Status503ServiceUnavailable);
        }
        try
        {
            await using var content = image.OpenReadStream();
            await storage.UploadAsync(key, content, "image/jpeg");
            return null;
        }
        catch (Exception ex) when (ex is AmazonServiceException or AmazonClientException or HttpRequestException)
        {
            logger.LogError(ex, "Falha ao enviar imagem para o armazenamento");
            return TypedResults.Problem("Não foi possível guardar a imagem. Tente de novo.", statusCode: StatusCodes.Status502BadGateway);
        }
    }

    private static string NewKey() => $"library/{Guid.NewGuid():N}.jpg";

    private static IQueryable<Story> OwnedBy(ClaimsPrincipal principal, AppDbContext db)
    {
        var userId = principal.GetUserId();
        return db.Stories.Where(s => s.UserId == userId);
    }

    private static ValidationProblem InvalidImage(string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["Image"] = [message] });
}
