using Jcf.PostAI.Core.Data;

namespace Jcf.PostAI.Core.Publishing;

/// <param name="ImageKey">Endereço do JPEG no bucket.</param>
/// <param name="BoardId">Pasta do Pinterest.</param>
public record PostContent(
    string ImageKey, string Title = "", string Description = "", string Link = "", string AltText = "", string? BoardId = null);

public record SocialTokens(string AccessToken, string? RefreshToken = null);

/// <summary>O que muda de uma rede para outra ao publicar.</summary>
public interface ISocialPublisher
{
    Network Network { get; }

    /// <returns>Tokens novos, ou nulo se este tipo de token não é renovado por aqui.</returns>
    Task<SocialTokens?> RefreshAsync(SocialTokens tokens);

    /// <returns>ID da publicação, quando serve para abri-la depois.</returns>
    Task<string?> PublishAsync(string accountId, string token, PostContent content);
}
