using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Jcf.PostAI.Api.Profiles;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Instagram;
using Jcf.PostAI.Core.Publishing;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Instagram;

public record ConnectInstagramRequest(
    [Required(ErrorMessage = "Informe o token de acesso."), MaxLength(1000, ErrorMessage = "O token é longo demais.")] string AccessToken);

/// <summary>Conexão de um perfil com o Instagram, pelo token que a pessoa gera na Meta.</summary>
public static class InstagramConnectionEndpoints
{
    public static void MapInstagramConnectionEndpoints(this IEndpointRouteBuilder app) =>
        app.MapPut("/api/instagram/profiles/{id:guid}/connection", ConnectAsync).WithTags("Instagram").RequireAuthorization();

    private static async Task<Results<NoContent, NotFound, ValidationProblem>> ConnectAsync(
        Guid id,
        ConnectInstagramRequest request,
        ClaimsPrincipal principal,
        AppDbContext db,
        InstagramClient instagram,
        TokenProtector protector)
    {
        var profile = await ProfileEndpoints.OwnedBy(principal, db, Network.Instagram).SingleOrDefaultAsync(p => p.Id == id);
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
        catch (SocialException ex)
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

    private static ValidationProblem Invalid(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });
}
