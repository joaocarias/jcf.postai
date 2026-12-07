namespace Jcf.PostAI.Core.Data;

/// <summary>Conta de uma rede social em que a pessoa publica.</summary>
public class SocialProfile
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required Guid UserId { get; init; }

    public required Network Network { get; init; }

    /// <summary>Sem o "@" e em minúsculas.</summary>
    public required string Username { get; set; }

    public required string Name { get; set; }

    public string Description { get; set; } = "";

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;

    /// <summary>ID da conta na API da rede; nulo enquanto não houver conexão.</summary>
    public string? AccountId { get; private set; }

    /// <summary>Cifrado pelo TokenProtector, como o de renovação.</summary>
    public byte[]? EncryptedToken { get; private set; }

    /// <summary>Só o Pinterest usa um token separado para renovar o acesso.</summary>
    public byte[]? EncryptedRefreshToken { get; private set; }

    public DateTime? TokenUpdatedAt { get; private set; }

    public void Connect(string accountId, byte[] encryptedToken, byte[]? encryptedRefreshToken = null)
    {
        AccountId = accountId;
        EncryptedToken = encryptedToken;
        EncryptedRefreshToken = encryptedRefreshToken;
        TokenUpdatedAt = DateTime.UtcNow;
    }

    public void Disconnect()
    {
        AccountId = null;
        EncryptedToken = null;
        EncryptedRefreshToken = null;
        TokenUpdatedAt = null;
    }
}
