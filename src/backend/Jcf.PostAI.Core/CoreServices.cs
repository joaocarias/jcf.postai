using Jcf.PostAI.Core.Campaigns;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Instagram;
using Jcf.PostAI.Core.Pinterest;
using Jcf.PostAI.Core.Publishing;
using Jcf.PostAI.Core.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace Jcf.PostAI.Core;

public static class CoreServices
{
    /// <summary>Registra o que a API e o worker usam: banco, armazenamento, redes sociais e relógio da loja.</summary>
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
        services.AddHttpClient<PinterestClient>(client =>
        {
            // A imagem vai dentro do pedido, que pode passar de 10 MB.
            client.Timeout = TimeSpan.FromSeconds(100);
        });
        services.AddScoped<ISocialPublisher, InstagramPublisher>();
        services.AddScoped<ISocialPublisher, PinterestPublisher>();
        services.AddScoped<PostPublisher>();

        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<StoreClock>();
        return services;
    }
}
