namespace Jcf.PostAI.Api.Data;

public class User
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    /// <summary>Sempre gravado na forma de <see cref="NormalizeEmail"/>.</summary>
    public required string Email { get; set; }

    public string PasswordHash { get; set; } = "";

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;

    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}
