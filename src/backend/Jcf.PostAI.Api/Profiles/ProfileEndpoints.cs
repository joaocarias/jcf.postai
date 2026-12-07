using System.ComponentModel.DataAnnotations;
using System.Linq.Expressions;
using System.Security.Claims;
using System.Text.RegularExpressions;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Core.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Jcf.PostAI.Api.Profiles;

public record ProfileResponse(Guid Id, string Username, string Name, string Description, bool IsConnected, DateTime CreatedAt);

public record ProfileRequest(
    [Required(ErrorMessage = "Informe o usuário."), MaxLength(50, ErrorMessage = "Use no máximo 30 caracteres.")] string Username,
    [Required(ErrorMessage = "Informe o nome."), MaxLength(100, ErrorMessage = "Use no máximo 100 caracteres.")] string Name,
    [MaxLength(1000, ErrorMessage = "Use no máximo 1000 caracteres.")] string? Description);

/// <summary>Cada pessoa só enxerga e altera os próprios perfis; os de outras respondem 404.</summary>
public static partial class ProfileEndpoints
{
    private const string DuplicateMessage = "Você já cadastrou este perfil.";

    private static readonly Expression<Func<SocialProfile, ProfileResponse>> ToResponse =
        p => new ProfileResponse(p.Id, p.Username, p.Name, p.Description, p.AccountId != null, p.CreatedAt);

    public static void MapProfileEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup($"{NetworkRoute.Prefix}/profiles").WithTags("Profiles").RequireAuthorization();

        group.MapGet("/", (Network network, ClaimsPrincipal principal, AppDbContext db, CancellationToken ct) =>
            OwnedBy(principal, db, network).OrderBy(p => p.Username).Select(ToResponse).ToListAsync(ct));
        group.MapGet("/{id:guid}", GetAsync);
        group.MapPost("/", CreateAsync);
        group.MapPut("/{id:guid}", UpdateAsync);
        group.MapDelete("/{id:guid}", DeleteAsync);
        group.MapDelete("/{id:guid}/connection", DisconnectAsync);
    }

    private static async Task<Results<Ok<ProfileResponse>, NotFound>> GetAsync(
        Network network, Guid id, ClaimsPrincipal principal, AppDbContext db, CancellationToken ct)
    {
        var profile = await OwnedBy(principal, db, network).Where(p => p.Id == id).Select(ToResponse).SingleOrDefaultAsync(ct);
        return profile is null ? TypedResults.NotFound() : TypedResults.Ok(profile);
    }

    private static async Task<Results<Created<ProfileResponse>, ValidationProblem>> CreateAsync(
        Network network, ProfileRequest request, ClaimsPrincipal principal, AppDbContext db)
    {
        var username = NormalizeUsername(request.Username);
        if (FindUsernameProblem(network, username) is { } problem)
        {
            return UsernameProblem(problem);
        }

        var profile = new SocialProfile
        {
            UserId = principal.GetUserId(),
            Network = network,
            Username = username,
            Name = request.Name.Trim(),
            Description = request.Description?.Trim() ?? "",
        };
        db.SocialProfiles.Add(profile);
        if (!await TrySaveAsync(db))
        {
            return UsernameProblem(DuplicateMessage);
        }

        return TypedResults.Created(
            $"/api/{network}/profiles/{profile.Id}".ToLowerInvariant(),
            new ProfileResponse(profile.Id, profile.Username, profile.Name, profile.Description, false, profile.CreatedAt));
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem>> UpdateAsync(
        Network network, Guid id, ProfileRequest request, ClaimsPrincipal principal, AppDbContext db)
    {
        var profile = await OwnedBy(principal, db, network).SingleOrDefaultAsync(p => p.Id == id);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }

        var username = NormalizeUsername(request.Username);
        if (FindUsernameProblem(network, username) is { } problem)
        {
            return UsernameProblem(problem);
        }

        if (profile.Username != username)
        {
            // A conexão pertence à conta anterior.
            profile.Disconnect();
        }
        profile.Username = username;
        profile.Name = request.Name.Trim();
        profile.Description = request.Description?.Trim() ?? "";
        return await TrySaveAsync(db) ? TypedResults.NoContent() : UsernameProblem(DuplicateMessage);
    }

    private static async Task<Results<NoContent, NotFound>> DeleteAsync(
        Network network, Guid id, ClaimsPrincipal principal, AppDbContext db)
    {
        var deleted = await OwnedBy(principal, db, network).Where(p => p.Id == id).ExecuteDeleteAsync();
        return deleted == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound>> DisconnectAsync(
        Network network, Guid id, ClaimsPrincipal principal, AppDbContext db)
    {
        var profile = await OwnedBy(principal, db, network).SingleOrDefaultAsync(p => p.Id == id);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }
        profile.Disconnect();
        await db.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    internal static IQueryable<SocialProfile> OwnedBy(ClaimsPrincipal principal, AppDbContext db, Network network)
    {
        var userId = principal.GetUserId();
        return db.SocialProfiles.Where(p => p.UserId == userId && p.Network == network);
    }

    private static string NormalizeUsername(string username) =>
        username.Trim().TrimStart('@').ToLowerInvariant();

    /// <returns>false se a pessoa já tem um perfil com o mesmo usuário nesta rede.</returns>
    private static async Task<bool> TrySaveAsync(AppDbContext db)
    {
        try
        {
            await db.SaveChangesAsync();
            return true;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return false;
        }
    }

    private static string? FindUsernameProblem(Network network, string username) => network switch
    {
        Network.Pinterest when !PinterestUsername().IsMatch(username) =>
            "Use de 3 a 30 letras sem acento, números ou sublinhados.",
        Network.Instagram when !InstagramUsername().IsMatch(username) =>
            "Use até 30 letras sem acento, números, pontos ou sublinhados. O ponto não pode ficar no início, no fim nem repetido.",
        _ => null,
    };

    private static ValidationProblem UsernameProblem(string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]>
        {
            [nameof(ProfileRequest.Username)] = [message],
        });

    // Regras de cada rede para nomes de usuário.
    [GeneratedRegex(@"\A(?=.{1,30}\z)[a-z0-9_]+(\.[a-z0-9_]+)*\z")]
    private static partial Regex InstagramUsername();

    [GeneratedRegex(@"\A[a-z0-9_]{3,30}\z")]
    private static partial Regex PinterestUsername();
}
