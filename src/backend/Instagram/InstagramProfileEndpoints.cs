using System.ComponentModel.DataAnnotations;
using System.Linq.Expressions;
using System.Security.Claims;
using System.Text.RegularExpressions;
using Jcf.PostAI.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Jcf.PostAI.Api.Instagram;

public record InstagramProfileResponse(Guid Id, string Username, string Name, string Description, bool IsConnected, DateTime CreatedAt);

public record InstagramProfileRequest(
    [Required(ErrorMessage = "Informe o usuário do Instagram."), MaxLength(50, ErrorMessage = "Use no máximo 30 caracteres.")] string Username,
    [Required(ErrorMessage = "Informe o nome."), MaxLength(100, ErrorMessage = "Use no máximo 100 caracteres.")] string Name,
    [MaxLength(1000, ErrorMessage = "Use no máximo 1000 caracteres.")] string? Description);

/// <summary>Cada pessoa só enxerga e altera os próprios perfis; os de outras respondem 404.</summary>
public static partial class InstagramProfileEndpoints
{
    private static readonly Expression<Func<InstagramProfile, InstagramProfileResponse>> ToResponse =
        p => new InstagramProfileResponse(p.Id, p.Username, p.Name, p.Description, p.InstagramUserId != null, p.CreatedAt);

    public static void MapInstagramProfileEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/instagram/profiles").WithTags("Instagram").RequireAuthorization();

        group.MapGet("/", (ClaimsPrincipal principal, AppDbContext db, CancellationToken ct) =>
            OwnedBy(principal, db).OrderBy(p => p.Username).Select(ToResponse).ToListAsync(ct));
        group.MapGet("/{id:guid}", GetAsync);
        group.MapPost("/", CreateAsync);
        group.MapPut("/{id:guid}", UpdateAsync);
        group.MapDelete("/{id:guid}", DeleteAsync);
    }

    private static async Task<Results<Ok<InstagramProfileResponse>, NotFound>> GetAsync(
        Guid id, ClaimsPrincipal principal, AppDbContext db, CancellationToken ct)
    {
        var profile = await OwnedBy(principal, db).Where(p => p.Id == id).Select(ToResponse).SingleOrDefaultAsync(ct);
        return profile is null ? TypedResults.NotFound() : TypedResults.Ok(profile);
    }

    private static async Task<Results<Created<InstagramProfileResponse>, ValidationProblem>> CreateAsync(
        InstagramProfileRequest request, ClaimsPrincipal principal, AppDbContext db)
    {
        var username = NormalizeUsername(request.Username);
        if (!UsernamePattern().IsMatch(username))
        {
            return InvalidUsername();
        }

        var profile = new InstagramProfile
        {
            UserId = GetUserId(principal),
            Username = username,
            Name = request.Name.Trim(),
            Description = request.Description?.Trim() ?? "",
        };
        db.InstagramProfiles.Add(profile);
        if (!await TrySaveAsync(db))
        {
            return DuplicateUsername();
        }

        return TypedResults.Created(
            $"/api/instagram/profiles/{profile.Id}",
            new InstagramProfileResponse(profile.Id, profile.Username, profile.Name, profile.Description, false, profile.CreatedAt));
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem>> UpdateAsync(
        Guid id, InstagramProfileRequest request, ClaimsPrincipal principal, AppDbContext db)
    {
        var profile = await OwnedBy(principal, db).SingleOrDefaultAsync(p => p.Id == id);
        if (profile is null)
        {
            return TypedResults.NotFound();
        }

        var username = NormalizeUsername(request.Username);
        if (!UsernamePattern().IsMatch(username))
        {
            return InvalidUsername();
        }

        if (profile.Username != username)
        {
            // A conexão pertence à conta anterior.
            profile.Disconnect();
        }
        profile.Username = username;
        profile.Name = request.Name.Trim();
        profile.Description = request.Description?.Trim() ?? "";
        return await TrySaveAsync(db) ? TypedResults.NoContent() : DuplicateUsername();
    }

    private static async Task<Results<NoContent, NotFound>> DeleteAsync(Guid id, ClaimsPrincipal principal, AppDbContext db)
    {
        var deleted = await OwnedBy(principal, db).Where(p => p.Id == id).ExecuteDeleteAsync();
        return deleted == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }

    internal static IQueryable<InstagramProfile> OwnedBy(ClaimsPrincipal principal, AppDbContext db)
    {
        var userId = GetUserId(principal);
        return db.InstagramProfiles.Where(p => p.UserId == userId);
    }

    private static Guid GetUserId(ClaimsPrincipal principal) =>
        Guid.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static string NormalizeUsername(string username) =>
        username.Trim().TrimStart('@').ToLowerInvariant();

    /// <returns>false se a pessoa já tem um perfil com o mesmo usuário do Instagram.</returns>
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

    private static ValidationProblem InvalidUsername() =>
        UsernameProblem("Use até 30 letras sem acento, números, pontos ou sublinhados. O ponto não pode ficar no início, no fim nem repetido.");

    private static ValidationProblem DuplicateUsername() =>
        UsernameProblem("Você já cadastrou este perfil.");

    private static ValidationProblem UsernameProblem(string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]>
        {
            [nameof(InstagramProfileRequest.Username)] = [message],
        });

    // Regras do próprio Instagram para nomes de usuário.
    [GeneratedRegex(@"\A(?=.{1,30}\z)[a-z0-9_]+(\.[a-z0-9_]+)*\z")]
    private static partial Regex UsernamePattern();
}
