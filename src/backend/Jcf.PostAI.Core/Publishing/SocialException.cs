namespace Jcf.PostAI.Core.Publishing;

/// <summary>Falha ao falar com uma rede social.</summary>
/// <param name="message">Texto que pode ser mostrado a quem usa o sistema.</param>
/// <param name="isUnconfirmed">A publicação pode ter saído mesmo com a falha.</param>
/// <param name="isLimitReached">A conta não pode publicar mais por enquanto.</param>
public class SocialException(
    string message, bool isInvalidToken = false, bool isUnconfirmed = false, bool isLimitReached = false, Exception? inner = null)
    : Exception(message, inner)
{
    public bool IsInvalidToken { get; } = isInvalidToken;

    public bool IsUnconfirmed { get; } = isUnconfirmed;

    /// <summary>Sem confirmação, a publicação pode ter saído, e repetir a duplicaria. Token vencido e limite não se resolvem em minutos.</summary>
    public bool CanRetry { get; } = !isInvalidToken && !isUnconfirmed && !isLimitReached;
}
