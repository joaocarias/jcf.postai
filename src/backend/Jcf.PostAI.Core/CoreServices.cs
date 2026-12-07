using Jcf.PostAI.Core.Campaigns;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Instagram;
using Jcf.PostAI.Core.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace Jcf.PostAI.Core;

public static class CoreServices
{
    /// <summary>Registra o que a API e o worker usam: banco, armazenamento, Instagram e relógio da loja.</summary>
    public static IServiceCollection AddCore(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Default")
            ?? throw new InvalidOperationException("ConnectionStrings:Default não configurada.");

        services.AddNpgsqlDataSource(connectionString);
        services.AddDbContext<AppDbContext>((provider, options) =>
            options.UseNpgsql(provider.GetRequiredService<NpgsqlDataSource>()));

        services.Configure<StorageOptions>(configuration.GetSection("Storage"));
        services.AddSingleton<MediaStorage>();
        services.AddSingleton<TokenProtector>();
        services.AddHttpClient<InstagramClient>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(30);
        });
        services.AddScoped<StoryPublisher>();

        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<StoreClock>();
        return services;
    }
}
