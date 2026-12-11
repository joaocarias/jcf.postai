using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Jcf.PostAI.Core.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace Jcf.PostAI.Api.Auth;

public record LoginRequest(
    [Required, EmailAddress, MaxLength(254)] string Email,
    [Required, MaxLength(128)] string Password);

public record CurrentUser(
    Guid Id,
    string Name,
    string Email,
    IEnumerable<string> Roles,
    bool InstagramEnabled,
    bool PinterestEnabled);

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

        group.MapGet("/me", MeAsync)
            .RequireAuthorization();
    }

    private static async Task<Results<Ok<CurrentUser>, UnauthorizedHttpResult>> MeAsync(
        ClaimsPrincipal principal, UserManager<User> users)
    {
        var user = await users.GetUserAsync(principal);
        return user is null ? TypedResults.Unauthorized() : TypedResults.Ok(await ToCurrentUserAsync(users, user));
    }

    private static async Task<CurrentUser> ToCurrentUserAsync(UserManager<User> users, User user) =>
        new(user.Id, user.Name, user.Email!, await users.GetRolesAsync(user), user.InstagramEnabled, user.PinterestEnabled);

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
            ? TypedResults.Ok(await ToCurrentUserAsync(users, user))
            : TypedResults.Unauthorized();
    }
}
