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

    /// <summary>Todo usuário básico já começa com acesso ao Instagram; o admin pode tirar depois.</summary>
    public bool InstagramEnabled { get; set; } = true;

    /// <summary>Diferente do Instagram, o Pinterest começa desligado: o admin libera quando quiser.</summary>
    public bool PinterestEnabled { get; set; }

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;
}
