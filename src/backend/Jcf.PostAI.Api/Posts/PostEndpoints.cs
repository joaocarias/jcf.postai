using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Amazon.Runtime;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Core.Campaigns;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Storage;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Posts;

/// <param name="CurrentCampaigns">Campanhas habilitadas e dentro do período que usam o story ou pin.</param>
public record PostResponse(
    Guid Id,
    string Name,
    string Description,
    string Link,
    string AltText,
    bool IsArchived,
    DateTime CreatedAt,
    IEnumerable<string> CurrentCampaigns);

public record PostRequest(
    [Required(ErrorMessage = "Informe o nome."), MaxLength(100, ErrorMessage = "Use no máximo 100 caracteres.")] string Name,
    bool IsArchived,
    [MaxLength(PinFields.DescriptionLength, ErrorMessage = PinFields.DescriptionTooLong)] string? Description = null,
    [MaxLength(PinFields.LinkLength, ErrorMessage = PinFields.LinkTooLong)] string? Link = null,
    [MaxLength(PinFields.AltTextLength, ErrorMessage = PinFields.AltTextTooLong)] string? AltText = null);

/// <summary>Stories e pins usados pelas campanhas. Cada pessoa só enxerga e altera os próprios.</summary>
public static class PostEndpoints
{
    private static readonly TimeSpan ImageUrlDuration = TimeSpan.FromMinutes(15);

    public static void MapPostEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup($"{NetworkRoute.Prefix}/posts").WithTags("Posts").RequireAuthorization();

        group.MapGet("/", ListAsync);
        group.MapGet("/{id:guid}/image", GetImageAsync);
        // Sem token antifalsificação: o cookie de sessão é SameSite=Strict e não acompanha envios de outros sites.
        group.MapPost("/", CreateAsync).DisableAntiforgery();
        group.MapPut("/{id:guid}", UpdateAsync);
        group.MapPut("/{id:guid}/image", ReplaceImageAsync).DisableAntiforgery();
    }

    private static Task<List<PostResponse>> ListAsync(
        Network network, ClaimsPrincipal principal, AppDbContext db, StoreClock clock, CancellationToken ct)
    {
        var today = clock.Today;
        return OwnedBy(principal, db, network)
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new PostResponse(
                p.Id,
                p.Name,
                p.Description,
                p.Link,
                p.AltText,
                p.IsArchived,
                p.CreatedAt,
                db.Campaigns
                    .Where(c => c.IsEnabled && c.StartDate <= today && c.EndDate >= today && c.Posts.Any(x => x.PostId == p.Id))
                    .Select(c => c.Name)
                    .ToList()))
            .ToListAsync(ct);
    }

    private static async Task<Results<RedirectHttpResult, NotFound>> GetImageAsync(
        Network network, Guid id, ClaimsPrincipal principal, AppDbContext db, MediaStorage storage, CancellationToken ct)
    {
        var key = await OwnedBy(principal, db, network).Where(p => p.Id == id).Select(p => p.ImageKey).SingleOrDefaultAsync(ct);
        return key is null || !storage.IsConfigured
            ? TypedResults.NotFound()
            : TypedResults.Redirect(await storage.GetTemporaryUrlAsync(key, ImageUrlDuration));
    }

    private static async Task<Results<Created, ValidationProblem, ProblemHttpResult>> CreateAsync(
        Network network,
        IFormFile image,
        [FromForm, Required(ErrorMessage = "Informe o nome."), MaxLength(100, ErrorMessage = "Use no máximo 100 caracteres.")] string name,
        ClaimsPrincipal principal,
        AppDbContext db,
        MediaStorage storage,
        ILogger<Post> logger)
    {
        if (await JpegUpload.FindProblemAsync(image) is { } problem)
        {
            return Invalid("Image", problem);
        }

        var post = new Post { UserId = principal.GetUserId(), Network = network, Name = name.Trim(), ImageKey = NewKey() };
        if (await UploadAsync(post.ImageKey, image, storage, logger) is { } failure)
        {
            return failure;
        }
        db.Posts.Add(post);
        await db.SaveChangesAsync();
        return TypedResults.Created($"/api/{network}/posts/{post.Id}".ToLowerInvariant());
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem>> UpdateAsync(
        Network network, Guid id, PostRequest request, ClaimsPrincipal principal, AppDbContext db)
    {
        var post = await OwnedBy(principal, db, network).SingleOrDefaultAsync(p => p.Id == id);
        if (post is null)
        {
            return TypedResults.NotFound();
        }
        if (PinFields.FindLinkProblem(request.Link) is { } problem)
        {
            return Invalid(nameof(request.Link), problem);
        }
        post.Name = request.Name.Trim();
        post.Description = request.Description?.Trim() ?? "";
        post.Link = request.Link?.Trim() ?? "";
        post.AltText = request.AltText?.Trim() ?? "";
        post.IsArchived = request.IsArchived;
        await db.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem, ProblemHttpResult>> ReplaceImageAsync(
        Network network, Guid id, IFormFile image, ClaimsPrincipal principal, AppDbContext db, MediaStorage storage, ILogger<Post> logger)
    {
        var post = await OwnedBy(principal, db, network).SingleOrDefaultAsync(p => p.Id == id);
        if (post is null)
        {
            return TypedResults.NotFound();
        }
        if (await JpegUpload.FindProblemAsync(image) is { } problem)
        {
            return Invalid("Image", problem);
        }

        var oldKey = post.ImageKey;
        post.ImageKey = NewKey();
        if (await UploadAsync(post.ImageKey, image, storage, logger) is { } failure)
        {
            return failure;
        }
        await db.SaveChangesAsync();
        await storage.TryDeleteAsync(oldKey);
        return TypedResults.NoContent();
    }

    /// <returns>A falha, ou nulo se a imagem foi guardada.</returns>
    internal static async Task<ProblemHttpResult?> UploadAsync(string key, IFormFile image, MediaStorage storage, ILogger logger)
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

    internal static string NewKey() => $"library/{Guid.NewGuid():N}.jpg";

    private static IQueryable<Post> OwnedBy(ClaimsPrincipal principal, AppDbContext db, Network network)
    {
        var userId = principal.GetUserId();
        return db.Posts.Where(p => p.UserId == userId && p.Network == network);
    }

    internal static ValidationProblem Invalid(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });
}
