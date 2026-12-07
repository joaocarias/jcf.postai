using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Publishing;
using Jcf.PostAI.Core.Storage;

namespace Jcf.PostAI.Core.Pinterest;

public class PinterestPublisher(PinterestClient pinterest, MediaStorage storage) : ISocialPublisher
{
    public Network Network => Network.Pinterest;

    public async Task<SocialTokens?> RefreshAsync(SocialTokens tokens) =>
        tokens.RefreshToken is null ? null : await pinterest.RefreshTokenAsync(tokens.RefreshToken);

    public async Task<string?> PublishAsync(string accountId, string token, PostContent content)
    {
        var image = await storage.DownloadAsync(content.ImageKey);
        return await pinterest.CreatePinAsync(token, content, image);
    }
}
