using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using System.Security.Cryptography;
using Amazon.Runtime;
using Jcf.PostAI.Api.Data;
using Jcf.PostAI.Api.Storage;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Instagram;

public record ConnectInstagramRequest(
    [Required(ErrorMessage = "Informe o token de acesso."), MaxLength(1000, ErrorMessage = "O token é longo demais.")] string AccessToken);

/// <summary>Conexão dos perfis com o Instagram e envio de stories.</summary>
public static class InstagramPublishingEndpoints
{
    // Limite da Meta para imagens de story.
    private const int MaxImageBytes = 8 * 1024 * 1024;
    private static readonly TimeSpan ImageUrlDuration = TimeSpan.FromMinutes(15);

    // O token do login do Instagram vale 60 dias; renovar com folga mantém ativa a conta que publica de vez em quando.
    private static readonly TimeSpan TokenRefreshAge = TimeSpan.FromDays(7);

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
        InstagramClient instagram,
        TokenProtector protector,
        MediaStorage storage,
        ILogger<InstagramClient> logger)
    {
        var profile = await InstagramProfileEndpoints.OwnedBy(principal, db).SingleOrDefaultAsync(p => p.Id == id);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }
        if (profile.InstagramUserId is null || profile.EncryptedToken is null)
        {
            return Failure("Conecte a conta do Instagram antes de enviar um story.", StatusCodes.Status409Conflict);
        }
        if (!storage.IsConfigured)
        {
            return Failure("O armazenamento de imagens ainda não foi configurado no servidor.", StatusCodes.Status503ServiceUnavailable);
        }
        if (image.Length > MaxImageBytes)
        {
            return Invalid("Image", "A imagem precisa ter no máximo 8 MB.");
        }

        await using var content = image.OpenReadStream();
        if (!await IsJpegAsync(content))
        {
            return Invalid("Image", "Envie uma imagem JPEG.");
        }

        var key = $"stories/{Guid.NewGuid():N}.jpg";
        var uploaded = false;
        try
        {
            var token = await GetFreshTokenAsync(profile, db, instagram, protector, logger);
            await storage.UploadAsync(key, content, "image/jpeg");
            uploaded = true;
            var url = await storage.GetTemporaryUrlAsync(key, ImageUrlDuration);
            await instagram.PublishImageStoryAsync(profile.InstagramUserId, token, url);
            return TypedResults.NoContent();
        }
        catch (InstagramException ex)
        {
            logger.LogWarning(ex, "Falha ao publicar story do perfil {ProfileId}", id);
            if (ex.IsInvalidToken)
            {
                profile.Disconnect();
                await db.SaveChangesAsync();
            }
            return Failure(ex.Message, StatusCodes.Status502BadGateway);
        }
        catch (CryptographicException ex)
        {
            logger.LogError(ex, "Token do perfil {ProfileId} não pôde ser lido; Instagram:TokenKey mudou?", id);
            profile.Disconnect();
            await db.SaveChangesAsync();
            return Failure("A conexão com o Instagram não pôde ser lida. Conecte a conta outra vez.", StatusCodes.Status409Conflict);
        }
        catch (Exception ex) when (!uploaded && ex is AmazonServiceException or AmazonClientException or HttpRequestException)
        {
            logger.LogError(ex, "Falha ao enviar imagem para o armazenamento");
            return Failure("Não foi possível guardar a imagem para envio. O story não foi publicado.", StatusCodes.Status502BadGateway);
        }
        finally
        {
            if (uploaded)
            {
                await DeleteImageAsync(storage, key, logger);
            }
        }
    }

    private static async Task<string> GetFreshTokenAsync(
        InstagramProfile profile, AppDbContext db, InstagramClient instagram, TokenProtector protector, ILogger logger)
    {
        var token = protector.Unprotect(profile.EncryptedToken!);
        if (!InstagramClient.CanRefresh(token) || DateTime.UtcNow - profile.TokenUpdatedAt < TokenRefreshAge)
        {
            return token;
        }

        try
        {
            token = await instagram.RefreshTokenAsync(token);
            profile.Connect(profile.InstagramUserId!, protector.Protect(token));
            await db.SaveChangesAsync();
        }
        catch (InstagramException ex) when (!ex.IsInvalidToken)
        {
            // O token atual ainda pode valer; a renovação é tentada de novo no próximo envio.
            logger.LogWarning(ex, "Falha ao renovar o token do perfil {ProfileId}", profile.Id);
        }
        return token;
    }

    private static async Task DeleteImageAsync(MediaStorage storage, string key, ILogger logger)
    {
        try
        {
            await storage.DeleteAsync(key);
        }
        catch (Exception ex)
        {
            // O story já teve o seu resultado; uma sobra no bucket não deve virar erro para a pessoa.
            logger.LogWarning(ex, "Imagem temporária {Key} não foi apagada do armazenamento", key);
        }
    }

    private static async Task<bool> IsJpegAsync(Stream content)
    {
        var header = new byte[3];
        var read = await content.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false);
        content.Position = 0;
        return read == header.Length && header is [0xFF, 0xD8, 0xFF];
    }

    private static ValidationProblem Invalid(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });

    private static ProblemHttpResult Failure(string message, int statusCode) =>
        TypedResults.Problem(message, statusCode: statusCode);
}
