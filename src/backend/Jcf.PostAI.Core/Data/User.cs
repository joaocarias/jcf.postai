using Microsoft.AspNetCore.Identity;

namespace Jcf.PostAI.Core.Data;

public class User : IdentityUser<Guid>
{
    public User()
    {
        Id = Guid.CreateVersion7();
    }

    /// <summary>O e-mail também é o nome de usuário do Identity.</summary>
    public User(string email) : this()
    {
        Email = email;
        UserName = email;
    }

    public string Name { get; set; } = "";

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;
}
