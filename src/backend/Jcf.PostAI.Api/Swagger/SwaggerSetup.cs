using System.Text.Json.Nodes;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Core.Data;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.OpenApi;

namespace Jcf.PostAI.Api.Swagger;

/// <summary>
/// Swagger com login pelo botão Authorize. Usar só em Development: o site autentica por cookie,
/// e o token daqui existe apenas para testar os endpoints.
/// </summary>
public static class SwaggerSetup
{
    private const string TokenScheme = "SwaggerToken";
    private const string TokenPath = "/swagger/token";

    public static void AddSwaggerWithLogin(this IServiceCollection services)
    {
        services.AddAuthentication().AddBearerToken(TokenScheme, options =>
            options.BearerTokenExpiration = TimeSpan.FromHours(1));

        // Requisições com token são autenticadas por ele; login e logout continuam no cookie.
        services.Configure<CookieAuthenticationOptions>(IdentityConstants.ApplicationScheme, options =>
        {
            options.ForwardDefaultSelector = http =>
                http.Request.Headers.Authorization.ToString().StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)
                    ? TokenScheme
                    : null;
            options.ForwardSignIn = IdentityConstants.ApplicationScheme;
            options.ForwardSignOut = IdentityConstants.ApplicationScheme;
        });

        services.AddOpenApi(options =>
        {
            options.AddDocumentTransformer((document, _, _) =>
            {
                document.Components ??= new OpenApiComponents();
                document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
                document.Components.SecuritySchemes[TokenScheme] = new OpenApiSecurityScheme
                {
                    Type = SecuritySchemeType.OAuth2,
                    Description = "Informe o e-mail em \"username\" e a senha em \"password\". Deixe os campos de client vazios.",
                    Flows = new OpenApiOAuthFlows
                    {
                        Password = new OpenApiOAuthFlow
                        {
                            TokenUrl = new Uri(TokenPath, UriKind.Relative),
                            Scopes = new Dictionary<string, string>(),
                        },
                    },
                    Extensions = new Dictionary<string, IOpenApiExtension>
                    {
                        // O ASP.NET Core devolve "accessToken" em vez do "access_token" que o Swagger espera.
                        ["x-tokenName"] = new JsonNodeExtension(JsonValue.Create("accessToken")),
                    },
                };
                return Task.CompletedTask;
            });

            options.AddOperationTransformer((operation, context, _) =>
            {
                if (context.Description.ActionDescriptor.EndpointMetadata.OfType<IAuthorizeData>().Any())
                {
                    operation.Security =
                    [
                        new OpenApiSecurityRequirement
                        {
                            [new OpenApiSecuritySchemeReference(TokenScheme, context.Document)] = [],
                        },
                    ];
                }
                return Task.CompletedTask;
            });
        });
    }

    public static void MapSwaggerWithLogin(this WebApplication app)
    {
        app.MapOpenApi("/swagger/{documentName}/swagger.json");
        app.UseSwaggerUI(options => options.SwaggerEndpoint("/swagger/v1/swagger.json", "Post AI v1"));

        app.MapPost(TokenPath, CreateTokenAsync)
            .DisableAntiforgery()
            .RequireRateLimiting(AuthEndpoints.LoginRateLimit)
            .ExcludeFromDescription();
    }

    private static async Task<IResult> CreateTokenAsync(
        [FromForm] string username,
        [FromForm] string password,
        UserManager<User> users,
        SignInManager<User> signIn)
    {
        var user = await users.FindByEmailAsync(username.Trim());
        if (user is null || !(await signIn.CheckPasswordSignInAsync(user, password, lockoutOnFailure: true)).Succeeded)
        {
            return Results.BadRequest(new { error = "invalid_grant", error_description = "E-mail ou senha incorretos." });
        }

        return Results.SignIn(await signIn.CreateUserPrincipalAsync(user), authenticationScheme: TokenScheme);
    }
}
