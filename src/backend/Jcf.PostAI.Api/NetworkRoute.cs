using Jcf.PostAI.Core.Data;

namespace Jcf.PostAI.Api;

/// <summary>Rotas que existem nas duas redes; o parâmetro "network" chega aos endpoints como o enum Network.</summary>
public static class NetworkRoute
{
    public const string Prefix = $"/api/{{{Parameter}:regex(^(instagram|pinterest)$)}}";

    private const string Parameter = "network";

    /// <summary>O endereço usa o nome da rede em minúsculas, e a leitura de enums na rota exige o nome exato.</summary>
    public static void UseNetworkRoute(this WebApplication app) => app.Use((http, next) =>
    {
        if (http.Request.RouteValues[Parameter] is string name)
        {
            http.Request.RouteValues[Parameter] = Enum.Parse<Network>(name, ignoreCase: true).ToString();
        }
        return next(http);
    });
}
