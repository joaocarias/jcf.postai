using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Jcf.PostAI.Core.Publishing;
using Microsoft.Extensions.Configuration;

namespace Jcf.PostAI.Core.Pinterest;

public record PinterestAccount(string Id, string Username);

public record PinterestBoard(string Id, string Name);

/// <summary>API v5 do Pinterest: https://developers.pinterest.com/docs/api/v5/</summary>
public class PinterestClient(HttpClient http, IConfiguration configuration)
{
    public const string NotConfiguredMessage = "O app do Pinterest ainda não foi configurado no servidor.";

    private const string Scopes = "boards:read,boards:write,pins:read,pins:write,user_accounts:read";
    private const int BoardPages = 10;

    private readonly string _appId = configuration["Pinterest:AppId"] ?? "";
    private readonly string _appSecret = configuration["Pinterest:AppSecret"] ?? "";
    private readonly string _authorizeUrl = configuration["Pinterest:AuthorizeUrl"] ?? "https://www.pinterest.com/oauth/";
    private readonly Uri _apiUrl = new(configuration["Pinterest:ApiUrl"] is { Length: > 0 } url ? url : "https://api.pinterest.com/");

    /// <summary>Página do sistema para onde o Pinterest devolve a pessoa. Precisa ser idêntica à cadastrada no app.</summary>
    public string RedirectUri { get; } = configuration["Pinterest:RedirectUri"] ?? "";

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_appId) && !string.IsNullOrWhiteSpace(_appSecret) && !string.IsNullOrWhiteSpace(RedirectUri);

    /// <summary>Página do Pinterest em que a pessoa autoriza o sistema.</summary>
    public string GetAuthorizeUrl(string state) =>
        $"{_authorizeUrl}?client_id={Uri.EscapeDataString(_appId)}&redirect_uri={Uri.EscapeDataString(RedirectUri)}"
        + $"&response_type=code&scope={Uri.EscapeDataString(Scopes)}&state={Uri.EscapeDataString(state)}";

    public Task<SocialTokens> ExchangeCodeAsync(string code) => RequestTokensAsync(new()
    {
        ["grant_type"] = "authorization_code",
        ["code"] = code,
        ["redirect_uri"] = RedirectUri,
    });

    /// <summary>O acesso vale 30 dias e o token de renovação, 60. Cada renovação devolve os dois novos.</summary>
    public async Task<SocialTokens> RefreshTokenAsync(string refreshToken)
    {
        var tokens = await RequestTokensAsync(new() { ["grant_type"] = "refresh_token", ["refresh_token"] = refreshToken });
        return tokens with { RefreshToken = tokens.RefreshToken ?? refreshToken };
    }

    public async Task<PinterestAccount> GetAccountAsync(string token)
    {
        var json = await CallAsync(HttpMethod.Get, "v5/user_account", token);
        var username = GetText(json, "username");
        return new PinterestAccount(FindText(json, "id") ?? username, username);
    }

    public async Task<IReadOnlyList<PinterestBoard>> GetBoardsAsync(string token)
    {
        var boards = new List<PinterestBoard>();
        string? bookmark = null;
        for (var page = 0; page < BoardPages; page++)
        {
            var next = bookmark is null ? "" : $"&bookmark={Uri.EscapeDataString(bookmark)}";
            var json = await CallAsync(HttpMethod.Get, $"v5/boards?page_size=250{next}", token);
            if (!json.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array)
            {
                throw Unexpected();
            }
            boards.AddRange(items.EnumerateArray().Select(b => new PinterestBoard(GetText(b, "id"), GetText(b, "name"))));
            bookmark = FindText(json, "bookmark");
            if (string.IsNullOrEmpty(bookmark))
            {
                break;
            }
        }
        return boards;
    }

    /// <returns>ID do pin.</returns>
    public async Task<string?> CreatePinAsync(string token, PostContent content, byte[] jpeg)
    {
        // A imagem vai no próprio pedido: assim ela pode ser apagada do bucket logo depois.
        var json = await CallAsync(HttpMethod.Post, "v5/pins", token, new
        {
            board_id = content.BoardId,
            title = NullIfEmpty(content.Title),
            description = NullIfEmpty(content.Description),
            link = NullIfEmpty(content.Link),
            alt_text = NullIfEmpty(content.AltText),
            media_source = new { source_type = "image_base64", content_type = "image/jpeg", data = Convert.ToBase64String(jpeg) },
        });
        return FindText(json, "id");
    }

    private async Task<SocialTokens> RequestTokensAsync(Dictionary<string, string> form)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(_apiUrl, "v5/oauth/token"));
        var credentials = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{_appId}:{_appSecret}"));
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", credentials);
        request.Content = new FormUrlEncodedContent(form);

        var (status, json) = await SendAsync(request, isPublishing: false);
        // Um 401 aqui é do app, e não da conta: não pode desconectar o perfil.
        return IsSuccess(status)
            ? new SocialTokens(GetText(json, "access_token"), FindText(json, "refresh_token"))
            : throw new SocialException($"O Pinterest não aceitou a autorização: {FindText(json, "message") ?? "motivo não informado"}");
    }

    private async Task<JsonElement> CallAsync(HttpMethod method, string path, string token, object? body = null)
    {
        using var request = new HttpRequestMessage(method, new Uri(_apiUrl, path));
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = body is null ? null : JsonContent.Create(body);

        // Só a criação de um pin envia conteúdo.
        var (status, json) = await SendAsync(request, isPublishing: body is not null);
        return status switch
        {
            _ when IsSuccess(status) => json,
            HttpStatusCode.Unauthorized => throw new SocialException("A autorização do Pinterest venceu ou foi removida. Conecte a conta outra vez.", isInvalidToken: true),
            HttpStatusCode.TooManyRequests => throw new SocialException("O Pinterest atingiu o limite de pedidos deste app. Tente mais tarde.", isLimitReached: true),
            _ => throw new SocialException($"O Pinterest recusou o pedido: {FindText(json, "message") ?? "motivo não informado"}"),
        };
    }

    private async Task<(HttpStatusCode Status, JsonElement Json)> SendAsync(HttpRequestMessage request, bool isPublishing)
    {
        try
        {
            using var response = await http.SendAsync(request);
            if ((int)response.StatusCode >= 500)
            {
                response.EnsureSuccessStatusCode();
            }
            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            return (response.StatusCode, document.RootElement.Clone());
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            // Sem resposta clara ao pedido de publicar, não dá para saber se o pin saiu.
            throw new SocialException(
                isPublishing
                    ? "O Pinterest não confirmou a publicação. Confira na conta se o pin apareceu antes de enviar de novo."
                    : "Não foi possível falar com o Pinterest. Tente de novo em instantes.",
                isUnconfirmed: isPublishing,
                inner: ex);
        }
    }

    private static bool IsSuccess(HttpStatusCode status) => (int)status is >= 200 and < 300;

    private static string? NullIfEmpty(string text) => text.Length == 0 ? null : text;

    private static SocialException Unexpected() => new("O Pinterest respondeu de um jeito inesperado.");

    private static string GetText(JsonElement json, string name) => FindText(json, name) ?? throw Unexpected();

    private static string? FindText(JsonElement json, string name) =>
        json.ValueKind == JsonValueKind.Object && json.TryGetProperty(name, out var value) && value.ValueKind is JsonValueKind.String or JsonValueKind.Number
            ? value.ToString()
            : null;
}
