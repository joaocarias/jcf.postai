using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Publishing;
using Jcf.PostAI.Core.Storage;
using Microsoft.Extensions.Logging;

namespace Jcf.PostAI.Core.Instagram;

public class InstagramPublisher(InstagramClient instagram, MediaStorage storage, ILogger<InstagramPublisher> logger) : ISocialPublisher
{
    private static readonly TimeSpan ImageUrlDuration = TimeSpan.FromMinutes(15);

    public Network Network => Network.Instagram;

    public async Task<SocialTokens?> RefreshAsync(SocialTokens tokens) =>
        InstagramClient.CanRefresh(tokens.AccessToken)
            ? new SocialTokens(await instagram.RefreshTokenAsync(tokens.AccessToken))
            : null;

    public async Task<string?> PublishAsync(string accountId, string token, PostContent content)
    {
        if (await HasReachedLimitAsync(accountId, token))
        {
            throw new SocialException("A conta atingiu o limite de publicações do Instagram em 24 horas.", isLimitReached: true);
        }
        var url = await storage.GetTemporaryUrlAsync(content.ImageKey, ImageUrlDuration);
        await instagram.PublishImageStoryAsync(accountId, token, url);
        return null;
    }

    private async Task<bool> HasReachedLimitAsync(string accountId, string token)
    {
        try
        {
            return await instagram.HasReachedLimitAsync(accountId, token);
        }
        catch (SocialException ex) when (!ex.IsInvalidToken)
        {
            // Sem essa resposta, o próprio Instagram recusa a publicação se o limite tiver acabado.
            logger.LogWarning(ex, "Falha ao consultar o limite de publicações da conta {AccountId}", accountId);
            return false;
        }
    }
}
