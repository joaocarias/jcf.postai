using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Amazon.Runtime;
using Jcf.PostAI.Api.Posts;
using Jcf.PostAI.Api.Profiles;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Publishing;
using Jcf.PostAI.Core.Storage;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Publications;

/// <summary>Envio avulso de um story ou de um pin, na hora e sem campanha.</summary>
public static class PublishPostEndpoints
{
    public static void MapPublishPostEndpoints(this IEndpointRouteBuilder app) =>
        app.MapPost($"{NetworkRoute.Prefix}/profiles/{{id:guid}}/posts", PublishAsync)
            .WithTags("Publications")
            .RequireAuthorization()
            // Sem token antifalsificação: o cookie de sessão é SameSite=Strict e não acompanha envios de outros sites.
            .DisableAntiforgery();

    // Os textos e a pasta só valem para pins.
    // Não usa o CancellationToken da requisição: fechar a página no meio não pode deixar o envio pela metade.
    private static async Task<Results<NoContent, NotFound, ValidationProblem, ProblemHttpResult>> PublishAsync(
        Network network,
        Guid id,
        IFormFile image,
        [FromForm, MaxLength(PinFields.TitleLength, ErrorMessage = PinFields.TitleTooLong)] string? title,
        [FromForm, MaxLength(PinFields.DescriptionLength, ErrorMessage = PinFields.DescriptionTooLong)] string? description,
        [FromForm, MaxLength(PinFields.LinkLength, ErrorMessage = PinFields.LinkTooLong)] string? link,
        [FromForm, MaxLength(PinFields.AltTextLength, ErrorMessage = PinFields.AltTextTooLong)] string? altText,
        [FromForm, RegularExpression("[0-9]{1,50}", ErrorMessage = "Escolha uma das pastas.")] string? boardId,
        ClaimsPrincipal principal,
        AppDbContext db,
        PostPublisher publisher,
        MediaStorage storage,
        ILogger<PostPublisher> logger)
    {
        var profile = await ProfileEndpoints.OwnedBy(principal, db, network).SingleOrDefaultAsync(p => p.Id == id);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }
        if (await db.PublishingSettings.AnyAsync(s => s.IsPaused))
        {
            return Failure("Os envios estão pausados pelo administrador.", StatusCodes.Status409Conflict);
        }
        if (publisher.FindObstacle(profile, string.IsNullOrEmpty(boardId) ? null : boardId) is { } obstacle)
        {
            return Failure(obstacle, StatusCodes.Status409Conflict);
        }
        if (PinFields.FindLinkProblem(link) is { } linkProblem)
        {
            return Invalid("Link", linkProblem);
        }
        if (await JpegUpload.FindProblemAsync(image) is { } problem)
        {
            return Invalid("Image", problem);
        }

        var content = new PostContent(
            $"stories/{Guid.NewGuid():N}.jpg", Clean(title), Clean(description), Clean(link), Clean(altText), boardId);
        var publication = new Publication { ProfileId = id, PostName = content.Title.Length == 0 ? null : content.Title };
        db.Publications.Add(publication);
        await db.SaveChangesAsync();

        try
        {
            await using var file = image.OpenReadStream();
            await storage.UploadAsync(content.ImageKey, file, "image/jpeg");
        }
        catch (Exception ex) when (ex is AmazonServiceException or AmazonClientException or HttpRequestException)
        {
            logger.LogError(ex, "Falha ao enviar imagem para o armazenamento");
            publication.Finish(PublicationStatus.Failed, $"Não foi possível guardar a imagem para envio. O {network.PostWord()} não foi publicado.");
            await db.SaveChangesAsync();
            return Failure(publication.Error!, StatusCodes.Status502BadGateway);
        }

        try
        {
            await publisher.PublishAsync(profile, content, publication);
        }
        finally
        {
            await storage.TryDeleteAsync(content.ImageKey);
        }
        return publication.Status == PublicationStatus.Published
            ? TypedResults.NoContent()
            : Failure(publication.Error!, StatusCodes.Status502BadGateway);
    }

    private static string Clean(string? text) => text?.Trim() ?? "";

    private static ValidationProblem Invalid(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });

    private static ProblemHttpResult Failure(string message, int statusCode) =>
        TypedResults.Problem(message, statusCode: statusCode);
}
