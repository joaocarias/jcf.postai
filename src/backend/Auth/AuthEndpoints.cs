using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Jcf.PostAI.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace Jcf.PostAI.Api.Auth;

public record LoginRequest(
    [Required, EmailAddress, MaxLength(254)] string Email,
    [Required, MaxLength(128)] string Password);

public record CurrentUser(string Email, IEnumerable<string> Roles);

public static class AuthEndpoints
{
    public const string LoginRateLimit = "login";

    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth").WithTags("Auth");

        group.MapPost("/login", LoginAsync).RequireRateLimiting(LoginRateLimit);

        group.MapPost("/logout", async (SignInManager<User> signIn) =>
        {
            await signIn.SignOutAsync();
            return TypedResults.NoContent();
        });

        group.MapGet("/me", (ClaimsPrincipal user) => new CurrentUser(
                user.FindFirstValue(ClaimTypes.Email)!,
                user.FindAll(ClaimTypes.Role).Select(role => role.Value)))
            .RequireAuthorization();
    }

    private static async Task<Results<Ok<CurrentUser>, UnauthorizedHttpResult>> LoginAsync(
        LoginRequest request,
        UserManager<User> users,
        SignInManager<User> signIn)
    {
        var user = await users.FindByEmailAsync(request.Email.Trim());
        if (user is null || await users.IsLockedOutAsync(user))
        {
            // Mesma resposta e mesmo tempo de uma senha errada, para não revelar quais e-mails existem.
            users.PasswordHasher.HashPassword(new User(), request.Password);
            return TypedResults.Unauthorized();
        }

        var result = await signIn.PasswordSignInAsync(user, request.Password, isPersistent: false, lockoutOnFailure: true);
        return result.Succeeded
            ? TypedResults.Ok(new CurrentUser(user.Email!, await users.GetRolesAsync(user)))
            : TypedResults.Unauthorized();
    }
}
