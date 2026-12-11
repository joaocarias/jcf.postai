using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Core.Data;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api;

/// <summary>
/// Bloqueia o acesso de quem não tem permissão para a rede: todo endereço que começa com
/// /api/instagram ou /api/pinterest, menos a integração externa (/api/integrations/...), que usa
/// outra autenticação. O admin nunca é bloqueado.
/// </summary>
public static class NetworkPermission
{
    public static void UseNetworkPermission(this WebApplication app) => app.Use(async (http, next) =>
    {
        var network = NetworkFromPath(http.Request.Path);
        if (network is null || http.User.Identity?.IsAuthenticated != true || http.User.IsInRole(RoleNames.Admin))
        {
            await next(http);
            return;
        }

        var db = http.RequestServices.GetRequiredService<AppDbContext>();
        var userId = http.User.GetUserId();
        var allowed = network == Network.Instagram
            ? await db.Users.Where(u => u.Id == userId).Select(u => u.InstagramEnabled).SingleOrDefaultAsync()
            : await db.Users.Where(u => u.Id == userId).Select(u => u.PinterestEnabled).SingleOrDefaultAsync();

        if (!allowed)
        {
            http.Response.StatusCode = StatusCodes.Status403Forbidden;
            await http.Response.WriteAsJsonAsync(new { detail = $"O acesso ao {network} não está liberado para esta conta." });
            return;
        }
        await next(http);
    });

    private static Network? NetworkFromPath(PathString path) => path switch
    {
        _ when path.StartsWithSegments("/api/instagram") => Network.Instagram,
        _ when path.StartsWithSegments("/api/pinterest") => Network.Pinterest,
        _ => null,
    };
}
