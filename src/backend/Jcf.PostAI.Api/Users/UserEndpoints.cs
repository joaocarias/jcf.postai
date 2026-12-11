using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Storage;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Users;

public record UserResponse(
    Guid Id,
    string Name,
    string Email,
    bool IsAdmin,
    bool InstagramEnabled,
    bool PinterestEnabled,
    DateTime CreatedAt);

public record CreateUserRequest(
    [Required(ErrorMessage = "Informe o nome."), MaxLength(100, ErrorMessage = "Use no máximo 100 caracteres.")] string Name,
    [Required(ErrorMessage = "Informe o e-mail."), EmailAddress(ErrorMessage = "Informe um e-mail válido."), MaxLength(254, ErrorMessage = "Use no máximo 254 caracteres.")] string Email,
    [Required(ErrorMessage = "Informe a senha."), MaxLength(128, ErrorMessage = "Use no máximo 128 caracteres.")] string Password,
    bool IsAdmin,
    bool InstagramEnabled = true,
    bool PinterestEnabled = false);

/// <param name="Password">Nova senha; vazia mantém a atual.</param>
public record UpdateUserRequest(
    [Required(ErrorMessage = "Informe o nome."), MaxLength(100, ErrorMessage = "Use no máximo 100 caracteres.")] string Name,
    [Required(ErrorMessage = "Informe o e-mail."), EmailAddress(ErrorMessage = "Informe um e-mail válido."), MaxLength(254, ErrorMessage = "Use no máximo 254 caracteres.")] string Email,
    [MaxLength(128, ErrorMessage = "Use no máximo 128 caracteres.")] string? Password,
    bool IsAdmin,
    bool InstagramEnabled = true,
    bool PinterestEnabled = false);

public static class UserEndpoints
{
    public static void MapUserEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin/users")
            .WithTags("Users")
            .RequireAuthorization(policy => policy.RequireRole(RoleNames.Admin));

        group.MapGet("/", (AppDbContext db, CancellationToken ct) =>
            ToResponse(db, db.Users.OrderBy(u => u.Name).ThenBy(u => u.Email)).ToListAsync(ct));
        group.MapGet("/{id:guid}", GetAsync);
        group.MapPost("/", CreateAsync);
        group.MapPut("/{id:guid}", UpdateAsync);
        group.MapDelete("/{id:guid}", DeleteAsync);
    }

    private static async Task<Results<Ok<UserResponse>, NotFound>> GetAsync(Guid id, AppDbContext db, CancellationToken ct)
    {
        var user = await ToResponse(db, db.Users.Where(u => u.Id == id)).SingleOrDefaultAsync(ct);
        return user is null ? TypedResults.NotFound() : TypedResults.Ok(user);
    }

    private static async Task<Results<Created<UserResponse>, ValidationProblem>> CreateAsync(
        CreateUserRequest request, AppDbContext db, UserManager<User> users)
    {
        var user = new User(request.Email.Trim())
        {
            Name = request.Name.Trim(),
            InstagramEnabled = request.InstagramEnabled,
            PinterestEnabled = request.PinterestEnabled,
        };

        await using var transaction = await db.Database.BeginTransactionAsync();
        var result = await users.CreateAsync(user, request.Password);
        if (result.Succeeded && request.IsAdmin)
        {
            result = await users.AddToRoleAsync(user, RoleNames.Admin);
        }
        if (!result.Succeeded)
        {
            return ToProblem(result);
        }
        await transaction.CommitAsync();

        return TypedResults.Created(
            $"/api/admin/users/{user.Id}",
            new UserResponse(user.Id, user.Name, user.Email!, request.IsAdmin, user.InstagramEnabled, user.PinterestEnabled, user.CreatedAt));
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem>> UpdateAsync(
        Guid id,
        UpdateUserRequest request,
        ClaimsPrincipal principal,
        AppDbContext db,
        UserManager<User> users,
        SignInManager<User> signIn)
    {
        var user = await users.FindByIdAsync(id.ToString());
        if (user is null)
        {
            return TypedResults.NotFound();
        }

        // Quem edita é admin; impedir que remova o próprio acesso garante que sempre reste um.
        var isSelf = IsSelf(principal, users, user);
        if (isSelf && !request.IsAdmin)
        {
            return Problem(nameof(request.IsAdmin), "Você não pode remover o seu próprio acesso ao admin.");
        }

        await using var transaction = await db.Database.BeginTransactionAsync();

        user.Name = request.Name.Trim();
        user.Email = user.UserName = request.Email.Trim();
        user.InstagramEnabled = request.InstagramEnabled;
        user.PinterestEnabled = request.PinterestEnabled;
        var result = await users.UpdateAsync(user);

        if (result.Succeeded && request.IsAdmin != await users.IsInRoleAsync(user, RoleNames.Admin))
        {
            result = request.IsAdmin
                ? await users.AddToRoleAsync(user, RoleNames.Admin)
                : await users.RemoveFromRoleAsync(user, RoleNames.Admin);
        }

        if (result.Succeeded && !string.IsNullOrEmpty(request.Password))
        {
            var token = await users.GeneratePasswordResetTokenAsync(user);
            result = await users.ResetPasswordAsync(user, token, request.Password);
            if (result.Succeeded)
            {
                // A senha nova também libera uma conta bloqueada por tentativas erradas.
                await users.SetLockoutEndDateAsync(user, null);
                await users.ResetAccessFailedCountAsync(user);
            }
        }

        if (!result.Succeeded)
        {
            return ToProblem(result);
        }
        await transaction.CommitAsync();

        if (isSelf)
        {
            // Trocar a senha invalida as sessões do usuário; renova a de quem está editando a própria conta.
            await signIn.RefreshSignInAsync(user);
        }
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem>> DeleteAsync(
        Guid id, ClaimsPrincipal principal, AppDbContext db, UserManager<User> users, MediaStorage storage)
    {
        var user = await users.FindByIdAsync(id.ToString());
        if (user is null)
        {
            return TypedResults.NotFound();
        }
        if (IsSelf(principal, users, user))
        {
            return Problem("Id", "Você não pode excluir a sua própria conta.");
        }

        // Os stories e pins saem do banco junto com o usuário; as imagens precisam ser apagadas do bucket à parte.
        var imageKeys = await db.Posts.Where(s => s.UserId == id).Select(s => s.ImageKey).ToListAsync();
        var result = await users.DeleteAsync(user);
        if (!result.Succeeded)
        {
            return ToProblem(result);
        }
        foreach (var key in imageKeys)
        {
            await storage.TryDeleteAsync(key);
        }
        return TypedResults.NoContent();
    }

    private static IQueryable<UserResponse> ToResponse(AppDbContext db, IQueryable<User> users) =>
        users.Select(u => new UserResponse(
            u.Id,
            u.Name,
            u.Email!,
            db.UserRoles.Any(ur => ur.UserId == u.Id && db.Roles.Any(r => r.Id == ur.RoleId && r.Name == RoleNames.Admin)),
            u.InstagramEnabled,
            u.PinterestEnabled,
            u.CreatedAt));

    private static bool IsSelf(ClaimsPrincipal principal, UserManager<User> users, User user) =>
        users.GetUserId(principal) == user.Id.ToString();

    private static ValidationProblem Problem(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });

    private static ValidationProblem ToProblem(IdentityResult result) =>
        TypedResults.ValidationProblem(result.Errors
            .GroupBy(
                e => e.Code.StartsWith("Password") ? "Password" : e.Code.Contains("Email") || e.Code.Contains("UserName") ? "Email" : "",
                e => e.Description)
            .ToDictionary(g => g.Key, g => g.Distinct().ToArray()));
}
