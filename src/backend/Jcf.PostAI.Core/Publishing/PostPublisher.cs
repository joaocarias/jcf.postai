using System.Security.Cryptography;
using Amazon.Runtime;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Jcf.PostAI.Core.Publishing;

/// <summary>Publica na rede do perfil uma imagem que já está no bucket e anota o resultado no registro do envio.</summary>
public class PostPublisher(
    AppDbContext db, IEnumerable<ISocialPublisher> networks, TokenProtector protector, MediaStorage storage, ILogger<PostPublisher> logger)
{
    // Os tokens que podem ser renovados valem 30 ou 60 dias; renovar com folga mantém ativa a conta que publica de vez em quando.
    private static readonly TimeSpan TokenRefreshAge = TimeSpan.FromDays(7);

    private static readonly TimeSpan RetryDelay = TimeSpan.FromMinutes(1);

    /// <summary>Motivo que impede qualquer envio para o perfil, ou nulo se ele pode publicar.</summary>
    public string? FindObstacle(SocialProfile profile, string? boardId)
    {
        if (profile.AccountId is null || profile.EncryptedToken is null)
        {
            return $"A conta do {profile.Network} não está conectada. Conecte a conta no perfil.";
        }
        if (profile.Network == Network.Pinterest && boardId is null)
        {
            return "Nenhuma pasta do Pinterest foi escolhida.";
        }
        return storage.IsConfigured ? null : MediaStorage.NotConfiguredMessage;
    }

    /// <param name="publication">Registro já gravado. O resultado é salvo nele, inclusive em caso de falha.</param>
    /// <param name="retryOnFailure">Tenta mais uma vez, um minuto depois, se o envio de uma campanha falhar.</param>
    /// <param name="stopping">Desiste da nova tentativa se o sistema estiver parando. Um envio em andamento termina.</param>
    public async Task PublishAsync(
        SocialProfile profile, PostContent content, Publication publication, bool retryOnFailure = false, CancellationToken stopping = default)
    {
        try
        {
            var token = await GetFreshTokenAsync(profile);
            try
            {
                publication.ExternalId = await For(profile).PublishAsync(profile.AccountId!, token, content);
            }
            catch (SocialException ex) when (retryOnFailure && ex.CanRetry)
            {
                logger.LogWarning(ex, "Falha ao publicar no perfil {ProfileId}; nova tentativa em {Delay}", profile.Id, RetryDelay);
                await Task.Delay(RetryDelay, stopping).ConfigureAwait(ConfigureAwaitOptions.SuppressThrowing);
                if (stopping.IsCancellationRequested || !await CanStillPublishAsync(publication))
                {
                    throw;
                }
                publication.ExternalId = await For(profile).PublishAsync(profile.AccountId!, token, content);
            }
            publication.Finish(PublicationStatus.Published);
        }
        catch (SocialException ex)
        {
            logger.LogWarning(ex, "Falha ao publicar no perfil {ProfileId}", profile.Id);
            if (ex.IsInvalidToken)
            {
                profile.Disconnect();
            }
            publication.Finish(ex.IsUnconfirmed ? PublicationStatus.Unconfirmed : PublicationStatus.Failed, ex.Message);
        }
        catch (CryptographicException ex)
        {
            logger.LogError(ex, "Token do perfil {ProfileId} não pôde ser lido; Instagram:TokenKey mudou?", profile.Id);
            profile.Disconnect();
            publication.Finish(PublicationStatus.Failed, $"A conexão com o {profile.Network} não pôde ser lida. Conecte a conta outra vez.");
        }
        catch (Exception ex) when (ex is AmazonClientException or AmazonServiceException or HttpRequestException or IOException)
        {
            logger.LogError(ex, "Falha ao ler a imagem {Key}", content.ImageKey);
            publication.Finish(PublicationStatus.Failed, "Não foi possível ler a imagem no armazenamento.");
        }

        await db.SaveChangesAsync();
        logger.LogInformation("Envio {PublicationId} do perfil {ProfileId}: {Status}", publication.Id, profile.Id, publication.Status);
    }

    /// <summary>Token do perfil conectado, renovado se já tiver alguns dias.</summary>
    /// <exception cref="CryptographicException">A chave que cifra os tokens mudou.</exception>
    public async Task<string> GetFreshTokenAsync(SocialProfile profile)
    {
        var tokens = new SocialTokens(
            protector.Unprotect(profile.EncryptedToken!),
            profile.EncryptedRefreshToken is { } refresh ? protector.Unprotect(refresh) : null);
        if (DateTime.UtcNow - profile.TokenUpdatedAt < TokenRefreshAge)
        {
            return tokens.AccessToken;
        }

        try
        {
            if (await For(profile).RefreshAsync(tokens) is { } renewed)
            {
                tokens = renewed;
                profile.Connect(
                    profile.AccountId!,
                    protector.Protect(renewed.AccessToken),
                    renewed.RefreshToken is { } next ? protector.Protect(next) : null);
                await db.SaveChangesAsync();
            }
        }
        catch (SocialException ex) when (!ex.IsInvalidToken)
        {
            // O token atual ainda pode valer; a renovação é tentada de novo no próximo envio.
            logger.LogWarning(ex, "Falha ao renovar o token do perfil {ProfileId}", profile.Id);
        }
        return tokens.AccessToken;
    }

    private ISocialPublisher For(SocialProfile profile) => networks.Single(n => n.Network == profile.Network);

    /// <summary>Durante a espera, o admin pode ter pausado os envios, ou a pessoa, desabilitado a campanha.</summary>
    private async Task<bool> CanStillPublishAsync(Publication publication) =>
        !await db.PublishingSettings.AnyAsync(s => s.IsPaused)
        && await db.Campaigns.AnyAsync(c => c.Id == publication.CampaignId && c.IsEnabled);
}
