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

        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<User>>();
        var admin = new User { Email = User.NormalizeEmail(email) };
        admin.PasswordHash = hasher.HashPassword(admin, password);
        db.Users.Add(admin);
        await db.SaveChangesAsync();
        app.Logger.LogInformation("Administrador inicial criado.");
    }
}
