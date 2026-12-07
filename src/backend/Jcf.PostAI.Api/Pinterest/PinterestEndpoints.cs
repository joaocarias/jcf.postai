using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using System.Security.Cryptography;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Api.Profiles;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Pinterest;
using Jcf.PostAI.Core.Publishing;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Pinterest;

/// <param name="RedirectUri">Endereço a cadastrar no app do Pinterest.</param>
public record PinterestAppResponse(bool IsConfigured, string RedirectUri);

public record PinterestAuthorizationResponse(string Url);

public record ConnectPinterestRequest([Required, MaxLength(2000)] string Code, [Required, MaxLength(2000)] string State);

public record ConnectPinterestResponse(Guid ProfileId);

/// <summary>
/// Conexão de um perfil com o Pinterest e leitura das pastas. A pessoa autoriza no site do Pinterest, que a devolve
/// a uma página do sistema com um código; é a página que o entrega aqui, porque o cookie de sessão (SameSite=Strict)
/// não acompanha quem chega de outro site.
/// </summary>
public static class PinterestEndpoints
{
    private static readonly TimeSpan AuthorizationDuration = TimeSpan.FromMinutes(15);

    public static void MapPinterestEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/pinterest").WithTags("Pinterest").RequireAuthorization();

        group.MapGet("/app", (PinterestClient pinterest) => new PinterestAppResponse(pinterest.IsConfigured, pinterest.RedirectUri));
        group.MapPost("/profiles/{id:guid}/authorization", AuthorizeAsync);
        group.MapPost("/connection", ConnectAsync);
        group.MapGet("/profiles/{id:guid}/boards", ListBoardsAsync);
    }

    private static async Task<Results<Ok<PinterestAuthorizationResponse>, NotFound, ProblemHttpResult>> AuthorizeAsync(
        Guid id, ClaimsPrincipal principal, AppDbContext db, PinterestClient pinterest, IDataProtectionProvider protection)
    {
        if (!await ProfileEndpoints.OwnedBy(principal, db, Network.Pinterest).AnyAsync(p => p.Id == id))
        {
            return TypedResults.NotFound();
        }
        if (!pinterest.IsConfigured)
        {
            return TypedResults.Problem(PinterestClient.NotConfiguredMessage, statusCode: StatusCodes.Status503ServiceUnavailable);
        }
        var state = StateProtector(principal, protection).Protect(id.ToString(), AuthorizationDuration);
        return TypedResults.Ok(new PinterestAuthorizationResponse(pinterest.GetAuthorizeUrl(state)));
    }

    private static async Task<Results<Ok<ConnectPinterestResponse>, NotFound, ProblemHttpResult>> ConnectAsync(
        ConnectPinterestRequest request,
        ClaimsPrincipal principal,
        AppDbContext db,
        PinterestClient pinterest,
        TokenProtector protector,
        IDataProtectionProvider protection)
    {
        Guid profileId;
        try
        {
            profileId = Guid.Parse(StateProtector(principal, protection).Unprotect(request.State));
        }
        catch (CryptographicException)
        {
            return Refused("Este pedido de conexão venceu ou é de outra pessoa. Comece de novo pelo perfil.");
        }

        var profile = await ProfileEndpoints.OwnedBy(principal, db, Network.Pinterest).SingleOrDefaultAsync(p => p.Id == profileId);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }

        try
        {
            var tokens = await pinterest.ExchangeCodeAsync(request.Code);
            var account = await pinterest.GetAccountAsync(tokens.AccessToken);
            if (!string.Equals(account.Username, profile.Username, StringComparison.OrdinalIgnoreCase))
            {
                return Refused($"Você autorizou a conta @{account.Username}, e o perfil é @{profile.Username}. Entre na conta certa no Pinterest e conecte de novo.");
            }
            profile.Connect(
                account.Id,
                protector.Protect(tokens.AccessToken),
                tokens.RefreshToken is { } refresh ? protector.Protect(refresh) : null);
        }
        catch (SocialException ex)
        {
            return Refused(ex.Message);
        }
        await db.SaveChangesAsync();
        return TypedResults.Ok(new ConnectPinterestResponse(profile.Id));
    }

    private static async Task<Results<Ok<IReadOnlyList<PinterestBoard>>, NotFound, ProblemHttpResult>> ListBoardsAsync(
        Guid id,
        ClaimsPrincipal principal,
        AppDbContext db,
        PinterestClient pinterest,
        PostPublisher publisher,
        ILogger<PinterestClient> logger)
    {
        var profile = await ProfileEndpoints.OwnedBy(principal, db, Network.Pinterest).SingleOrDefaultAsync(p => p.Id == id);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }
        if (profile.EncryptedToken is null)
        {
            return Refused("A conta do Pinterest não está conectada. Conecte a conta no perfil.");
        }

        try
        {
            return TypedResults.Ok(await pinterest.GetBoardsAsync(await publisher.GetFreshTokenAsync(profile)));
        }
        catch (Exception ex) when (ex is SocialException { IsInvalidToken: true } or CryptographicException)
        {
            logger.LogWarning(ex, "Conexão do perfil {ProfileId} não vale mais", id);
            profile.Disconnect();
            await db.SaveChangesAsync();
            return Refused("A conexão com o Pinterest não vale mais. Conecte a conta outra vez no perfil.");
        }
        catch (SocialException ex)
        {
            return TypedResults.Problem(ex.Message, statusCode: StatusCodes.Status502BadGateway);
        }
    }

    /// <summary>O pedido só pode ser concluído por quem o começou: sem isso, um link pronto conectaria a conta de outra pessoa.</summary>
    private static ITimeLimitedDataProtector StateProtector(ClaimsPrincipal principal, IDataProtectionProvider protection) =>
        protection.CreateProtector("Pinterest.Authorization", principal.GetUserId().ToString()).ToTimeLimitedDataProtector();

    private static ProblemHttpResult Refused(string message) =>
        TypedResults.Problem(message, statusCode: StatusCodes.Status422UnprocessableEntity);
}
