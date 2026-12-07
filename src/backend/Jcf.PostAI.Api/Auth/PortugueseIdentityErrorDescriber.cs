using Microsoft.AspNetCore.Identity;

namespace Jcf.PostAI.Api.Auth;

/// <summary>Traduz os erros do Identity que podem aparecer com as regras configuradas no Program.cs.</summary>
public class PortugueseIdentityErrorDescriber : IdentityErrorDescriber
{
    private const string EmailInUse = "Já existe um usuário com este e-mail.";

    public override IdentityError DuplicateEmail(string email) =>
        new() { Code = nameof(DuplicateEmail), Description = EmailInUse };

    // O nome de usuário é o próprio e-mail.
    public override IdentityError DuplicateUserName(string userName) =>
        new() { Code = nameof(DuplicateUserName), Description = EmailInUse };

    public override IdentityError InvalidEmail(string? email) =>
        new() { Code = nameof(InvalidEmail), Description = "Informe um e-mail válido." };

    public override IdentityError PasswordTooShort(int length) =>
        new() { Code = nameof(PasswordTooShort), Description = $"A senha precisa ter pelo menos {length} caracteres." };
}
