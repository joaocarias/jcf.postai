namespace Jcf.PostAI.Core.Data;

public class InstagramProfile
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required Guid UserId { get; init; }

    /// <summary>Sem o "@" e em minúsculas.</summary>
    public required string Username { get; set; }

    public required string Name { get; set; }

    public string Description { get; set; } = "";

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;

    /// <summary>ID da conta profissional na API do Instagram; nulo enquanto não houver conexão.</summary>
    public string? InstagramUserId { get; private set; }

    /// <summary>Cifrado pelo TokenProtector.</summary>
    public byte[]? EncryptedToken { get; private set; }

    public DateTime? TokenUpdatedAt { get; private set; }

    public void Connect(string instagramUserId, byte[] encryptedToken)
    {
        InstagramUserId = instagramUserId;
        EncryptedToken = encryptedToken;
        TokenUpdatedAt = DateTime.UtcNow;
    }

    public void Disconnect()
    {
        InstagramUserId = null;
        EncryptedToken = null;
        TokenUpdatedAt = null;
    }
}
