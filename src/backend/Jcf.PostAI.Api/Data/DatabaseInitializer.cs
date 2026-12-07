using Jcf.PostAI.Core.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Data;

public static class DatabaseInitializer
{
    /// <summary>Aplica as migrations e cria o primeiro administrador se ainda não houver usuários.</summary>
    public static async Task InitializeDatabaseAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.MigrateAsync();

        if (await db.Users.AnyAsync())
        {
            return;
        }

        var email = app.Configuration["Admin:Email"];
        var password = app.Configuration["Admin:Password"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            app.Logger.LogWarning("Nenhum usuário cadastrado. Defina Admin:Email e Admin:Password para criar o administrador.");
            return;
        }

        var users = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var admin = new User(email.Trim()) { Name = "Administrador", EmailConfirmed = true };

        // Transação: sem ela, uma falha no perfil deixaria um usuário sem acesso e impediria nova tentativa.
        await using var transaction = await db.Database.BeginTransactionAsync();
        EnsureSucceeded(await users.CreateAsync(admin, password));
        EnsureSucceeded(await users.AddToRoleAsync(admin, RoleNames.Admin));
        await transaction.CommitAsync();
        app.Logger.LogInformation("Administrador inicial criado.");
    }

    private static void EnsureSucceeded(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            var errors = string.Join(" ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Não foi possível criar o administrador inicial: {errors}");
        }
    }
}
