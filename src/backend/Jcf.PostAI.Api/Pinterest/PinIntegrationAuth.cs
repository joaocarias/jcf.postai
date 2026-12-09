using System.Net.Http.Headers;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using Jcf.PostAI.Core.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace Jcf.PostAI.Api.Pinterest;

/// <summary>
/// Chave fixa para outro programa cadastrar pins em nome de uma pessoa, sem a senha dela.
/// Só é aceita nos endpoints que pedem esta política; nos outros não vale como login.
/// </summary>
public class PinIntegrationAuth(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    IConfiguration configuration,
    UserManager<User> users) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    private const string SchemeName = "PinIntegration";
    private const int MinKeyLength = 32;

    public static readonly AuthorizationPolicy Policy =
        new AuthorizationPolicyBuilder(SchemeName).RequireAuthenticatedUser().Build();

    public static void Add(IServiceCollection services) =>
        services.AddAuthentication().AddScheme<AuthenticationSchemeOptions, PinIntegrationAuth>(SchemeName, null);

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!AuthenticationHeaderValue.TryParse(Request.Headers.Authorization, out var header)
            || !header.Scheme.Equals("Bearer", StringComparison.OrdinalIgnoreCase))
        {
            return AuthenticateResult.NoResult();
        }

        var key = configuration["Integrations:Pins:Key"] ?? "";
        if (key.Length < MinKeyLength)
        {
            return AuthenticateResult.Fail($"A chave de integração não foi configurada ou tem menos de {MinKeyLength} caracteres.");
        }
        // Compara em tempo constante, para o tempo de resposta não revelar a chave.
        if (!CryptographicOperations.FixedTimeEquals(Hash(header.Parameter ?? ""), Hash(key)))
        {
            return AuthenticateResult.Fail("Chave de integração incorreta.");
        }

        var user = await users.FindByEmailAsync(configuration["Integrations:Pins:UserEmail"] ?? "");
        if (user is null)
        {
            return AuthenticateResult.Fail("Não há usuário com o e-mail configurado para a integração.");
        }
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, user.Id.ToString())], Scheme.Name);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name));
    }

    private static byte[] Hash(string value) => SHA256.HashData(Encoding.UTF8.GetBytes(value));
}
