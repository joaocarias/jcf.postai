using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.Extensions.Configuration;

namespace Jcf.PostAI.Core.Instagram;

public record InstagramAccount(string Id, string Username);

/// <param name="message">Texto que pode ser mostrado a quem usa o sistema.</param>
/// <param name="isUnconfirmed">O story pode ter sido publicado mesmo com a falha.</param>
public class InstagramException(string message, bool isInvalidToken = false, bool isUnconfirmed = false, Exception? inner = null)
    : Exception(message, inner)
{
    public bool IsInvalidToken { get; } = isInvalidToken;

    public bool IsUnconfirmed { get; } = isUnconfirmed;
}

/// <summary>
/// API do Instagram com login unificado ou com login do Instagram. Cada login tem o seu token e o seu endereço:
/// https://developers.facebook.com/documentation/instagram-platform/overview
/// </summary>
public class InstagramClient(HttpClient http, IConfiguration configuration)
{
    private readonly Uri _unifiedLoginUrl = new(configuration["Instagram:UnifiedLoginBaseUrl"] ?? "https://graph.facebook.com/");
    private readonly Uri _instagramLoginUrl = new(configuration["Instagram:BaseUrl"] ?? "https://graph.instagram.com/");

    private const string Version = "v27.0";
    private const int InvalidTokenCode = 190;
    private const int DefaultLimit = 50;
    private static readonly TimeSpan StatusInterval = TimeSpan.FromSeconds(3);
    private const int StatusAttempts = 20;

    /// <summary>Só o token do login do Instagram é renovado por aqui. A validade do unificado é escolhida no painel da Meta.</summary>
    public static bool CanRefresh(string token) => IsInstagramLogin(token);

    /// <summary>Contas que o token pode usar. O do login unificado pode dar acesso a mais de uma.</summary>
    public async Task<IReadOnlyList<InstagramAccount>> GetAccountsAsync(string token)
    {
        if (!IsInstagramLogin(token))
        {
            // No login unificado, /me é o usuário de sistema da empresa, e não a conta do Instagram.
            var assigned = await SendAsync(HttpMethod.Get, $"{Version}/me/assigned_instagram_accounts?fields=id,username&limit=100", token);
            return assigned.TryGetProperty("data", out var accounts) && accounts.ValueKind == JsonValueKind.Array
                ? [.. accounts.EnumerateArray().Select(a => new InstagramAccount(GetText(a, "id"), GetText(a, "username")))]
                : throw new InstagramException("O Instagram respondeu de um jeito inesperado.");
        }

        var json = await SendAsync(HttpMethod.Get, $"{Version}/me?fields=user_id,username", token);
        // A documentação mostra a conta dentro de "data"; a API também responde sem esse nível.
        if (json.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Array && data.GetArrayLength() > 0)
        {
            json = data[0];
        }
        return [new InstagramAccount(GetText(json, "user_id"), GetText(json, "username"))];
    }

    /// <summary>Troca o token por um novo, válido por mais 60 dias. O atual precisa ter pelo menos 24 horas.</summary>
    public async Task<string> RefreshTokenAsync(string token)
    {
        var json = await SendAsync(
            HttpMethod.Get,
            $"refresh_access_token?grant_type=ig_refresh_token&access_token={Uri.EscapeDataString(token)}",
            token);
        return GetText(json, "access_token");
    }

    /// <summary>Informa se a conta já usou todas as publicações que o Instagram permite em 24 horas.</summary>
    public async Task<bool> HasReachedLimitAsync(string accountId, string token)
    {
        var json = await SendAsync(HttpMethod.Get, $"{Version}/{accountId}/content_publishing_limit?fields=quota_usage,config", token);
        if (!json.TryGetProperty("data", out var data) || data.ValueKind != JsonValueKind.Array || data.GetArrayLength() == 0
            || !int.TryParse(FindText(data[0], "quota_usage"), out var used))
        {
            throw new InstagramException("O Instagram respondeu de um jeito inesperado.");
        }
        var hasTotal = data[0].TryGetProperty("config", out var config) & int.TryParse(FindText(config, "quota_total"), out var total);
        return used >= (hasTotal ? total : DefaultLimit);
    }

    /// <param name="imageUrl">Endereço de onde a Meta vai baixar o JPEG.</param>
    public async Task PublishImageStoryAsync(string accountId, string token, string imageUrl)
    {
        var container = await SendAsync(HttpMethod.Post, $"{Version}/{accountId}/media", token, new()
        {
            ["media_type"] = "STORIES",
            ["image_url"] = imageUrl,
        });
        var containerId = GetText(container, "id");

        await WaitUntilReadyAsync(containerId, token);

        await SendAsync(
            HttpMethod.Post,
            $"{Version}/{accountId}/media_publish",
            token,
            new() { ["creation_id"] = containerId },
            isPublishing: true);
    }

    // Os tokens do login do Instagram começam com "IG"; os do login unificado, com "EA".
    private static bool IsInstagramLogin(string token) => token.StartsWith("IG", StringComparison.Ordinal);

    private async Task WaitUntilReadyAsync(string containerId, string token)
    {
        for (var attempt = 0; attempt < StatusAttempts; attempt++)
        {
            var json = await SendAsync(HttpMethod.Get, $"{Version}/{containerId}?fields=status_code", token);
            switch (GetText(json, "status_code"))
            {
                case "FINISHED":
                    return;
                case "ERROR" or "EXPIRED":
                    throw new InstagramException("O Instagram não conseguiu processar a imagem.");
            }
            await Task.Delay(StatusInterval);
        }
        throw new InstagramException("O Instagram demorou demais para processar a imagem. O story não foi publicado.");
    }

    private async Task<JsonElement> SendAsync(
        HttpMethod method,
        string path,
        string token,
        Dictionary<string, string>? form = null,
        bool isPublishing = false)
    {
        using var request = new HttpRequestMessage(method, new Uri(IsInstagramLogin(token) ? _instagramLoginUrl : _unifiedLoginUrl, path));
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = form is null ? null : new FormUrlEncodedContent(form);

        try
        {
            using var response = await http.SendAsync(request);
            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            if (response.IsSuccessStatusCode)
            {
                return document.RootElement.Clone();
            }
            if (isPublishing)
            {
                // Um erro interno do Instagram (5xx) não garante que o story deixou de sair.
                ThrowIfServerError(response);
            }
            throw ToException(document.RootElement);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            // Sem resposta clara ao pedido de publicar, não dá para saber se o story saiu.
            throw new InstagramException(
                isPublishing
                    ? "O Instagram não confirmou a publicação. Confira na conta se o story apareceu antes de enviar de novo."
                    : "Não foi possível falar com o Instagram. Tente de novo em instantes.",
                isUnconfirmed: isPublishing,
                inner: ex);
        }
    }

    private static void ThrowIfServerError(HttpResponseMessage response)
    {
        if ((int)response.StatusCode >= 500)
        {
            response.EnsureSuccessStatusCode();
        }
    }

    private static InstagramException ToException(JsonElement json)
    {
        if (json.ValueKind != JsonValueKind.Object || !json.TryGetProperty("error", out var error) || error.ValueKind != JsonValueKind.Object)
        {
            return new InstagramException("O Instagram recusou o pedido sem informar o motivo.");
        }
        if (error.TryGetProperty("code", out var code) && code.ValueKind == JsonValueKind.Number && code.GetInt32() == InvalidTokenCode)
        {
            return new InstagramException("O token do Instagram é inválido ou venceu. Gere um novo e conecte a conta outra vez.", isInvalidToken: true);
        }
        var reason = FindText(error, "error_user_msg") ?? FindText(error, "message") ?? "motivo não informado";
        return new InstagramException($"O Instagram recusou o pedido: {reason}");
    }

    private static string GetText(JsonElement json, string name) =>
        FindText(json, name) ?? throw new InstagramException("O Instagram respondeu de um jeito inesperado.");

    private static string? FindText(JsonElement json, string name) =>
        json.ValueKind == JsonValueKind.Object && json.TryGetProperty(name, out var value) && value.ValueKind is JsonValueKind.String or JsonValueKind.Number
            ? value.ToString()
            : null;
}
