using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Amazon.Runtime;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Instagram;
using Jcf.PostAI.Api.Storage;
using Jcf.PostAI.Core.Storage;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Instagram;

public record ConnectInstagramRequest(
    [Required(ErrorMessage = "Informe o token de acesso."), MaxLength(1000, ErrorMessage = "O token é longo demais.")] string AccessToken);

/// <summary>Conexão dos perfis com o Instagram e envio de stories.</summary>
public static class InstagramPublishingEndpoints
{
    public static void MapInstagramPublishingEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/instagram/profiles/{id:guid}").WithTags("Instagram").RequireAuthorization();

        group.MapPut("/connection", ConnectAsync);
        group.MapDelete("/connection", DisconnectAsync);
        // Sem token antifalsificação: o cookie de sessão é SameSite=Strict e não acompanha envios de outros sites.
        group.MapPost("/stories", PublishStoryAsync).DisableAntiforgery();
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem>> ConnectAsync(
        Guid id,
        ConnectInstagramRequest request,
        ClaimsPrincipal principal,
        AppDbContext db,
        InstagramClient instagram,
        TokenProtector protector)
    {
        var profile = await InstagramProfileEndpoints.OwnedBy(principal, db).SingleOrDefaultAsync(p => p.Id == id);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }

        var token = request.AccessToken.Trim();
        IReadOnlyList<InstagramAccount> accounts;
        try
        {
            accounts = await instagram.GetAccountsAsync(token);
        }
        catch (InstagramException ex)
        {
            return Invalid(nameof(request.AccessToken), ex.Message);
        }

        if (accounts.Count == 0)
        {
            return Invalid(nameof(request.AccessToken), "Este token não dá acesso a nenhuma conta do Instagram. Gere outro e selecione a conta ao autorizar.");
        }
        var account = accounts.FirstOrDefault(a => string.Equals(a.Username, profile.Username, StringComparison.OrdinalIgnoreCase));
        if (account is null)
        {
            var usernames = string.Join(", ", accounts.Select(a => $"@{a.Username}"));
            return Invalid(nameof(request.AccessToken), $"Este token é de {usernames}, e o perfil é @{profile.Username}.");
        }

        profile.Connect(account.Id, protector.Protect(token));
        await db.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound>> DisconnectAsync(Guid id, ClaimsPrincipal principal, AppDbContext db)
    {
        var profile = await InstagramProfileEndpoints.OwnedBy(principal, db).SingleOrDefaultAsync(p => p.Id == id);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }
        profile.Disconnect();
        await db.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    // Não usa o CancellationToken da requisição: fechar a página no meio não pode deixar o envio pela metade.
    private static async Task<Results<NoContent, NotFound, ValidationProblem, ProblemHttpResult>> PublishStoryAsync(
        Guid id,
        IFormFile image,
        ClaimsPrincipal principal,
        AppDbContext db,
        StoryPublisher publisher,
        MediaStorage storage,
        ILogger<InstagramClient> logger)
    {
        var profile = await InstagramProfileEndpoints.OwnedBy(principal, db).SingleOrDefaultAsync(p => p.Id == id);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }
        if (await db.PublishingSettings.AnyAsync(s => s.IsPaused))
        {
            return Failure("Os envios estão pausados pelo administrador.", StatusCodes.Status409Conflict);
        }
        if (publisher.FindObstacle(profile) is { } obstacle)
        {
            return Failure(obstacle, StatusCodes.Status409Conflict);
        }
        if (await JpegUpload.FindProblemAsync(image) is { } problem)
        {
            return Invalid("Image", problem);
        }

        var publication = new Publication { ProfileId = id };
        db.Publications.Add(publication);
        await db.SaveChangesAsync();

        var key = $"stories/{Guid.NewGuid():N}.jpg";
        try
        {
            await using var content = image.OpenReadStream();
            await storage.UploadAsync(key, content, "image/jpeg");
        }
        catch (Exception ex) when (ex is AmazonServiceException or AmazonClientException or HttpRequestException)
        {
            logger.LogError(ex, "Falha ao enviar imagem para o armazenamento");
            publication.Finish(PublicationStatus.Failed, "Não foi possível guardar a imagem para envio. O story não foi publicado.");
            await db.SaveChangesAsync();
            return Failure(publication.Error!, StatusCodes.Status502BadGateway);
        }

        try
        {
            await publisher.PublishAsync(profile, key, publication);
        }
        finally
        {
            await storage.TryDeleteAsync(key);
        }
        return publication.Status == PublicationStatus.Published
            ? TypedResults.NoContent()
            : Failure(publication.Error!, StatusCodes.Status502BadGateway);
    }

    private static ValidationProblem Invalid(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });

    private static ProblemHttpResult Failure(string message, int statusCode) =>
        TypedResults.Problem(message, statusCode: statusCode);
}
