using Jcf.PostAI.Api.Posts;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Storage;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Processes;

public record AccessCaptureResponse(
    Guid Id,
    DateTime CreatedAt,
    string Ip,
    string DeviceType,
    string UserAgent,
    double? Latitude,
    double? Longitude,
    double? LocationAccuracy,
    bool HasPhoto,
    bool HasScreenshot);

public record CreateCaptureResponse(Guid Id);

/// <param name="Latitude">Nulo quando a localização foi recusada; o registro é enviado do mesmo jeito.</param>
public record LocationRequest(double? Latitude, double? Longitude, double? Accuracy);

/// <summary>
/// Página interna /processos: registra quem acessou, com aviso prévio na tela. O registro é criado assim que a
/// página abre, com o IP e o tipo de dispositivo; localização, foto e captura de tela chegam depois, cada uma
/// em sua própria chamada, porque dependem de permissões que a pessoa pode demorar a decidir ou recusar.
/// </summary>
public static class ProcessEndpoints
{
    public const string CaptureRateLimit = "processos";

    private static readonly TimeSpan ImageUrlDuration = TimeSpan.FromMinutes(15);

    public static void MapProcessEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/processos")
            .WithTags("Processes")
            .RequireRateLimiting(CaptureRateLimit);
        group.MapPost("/", CreateAsync);
        group.MapPut("/{id:guid}/localizacao", UpdateLocationAsync);
        group.MapPut("/{id:guid}/foto", (Guid id, IFormFile? photo, AppDbContext db, MediaStorage storage, ILogger<AccessCapture> logger, CancellationToken ct) =>
            UpdateImageAsync(id, photo, db, storage, logger, c => c.PhotoKey, (c, key) => c.PhotoKey = key, ct)).DisableAntiforgery();
        group.MapPut("/{id:guid}/print", (Guid id, IFormFile? screenshot, AppDbContext db, MediaStorage storage, ILogger<AccessCapture> logger, CancellationToken ct) =>
            UpdateImageAsync(id, screenshot, db, storage, logger, c => c.ScreenshotKey, (c, key) => c.ScreenshotKey = key, ct)).DisableAntiforgery();

        var admin = app.MapGroup("/api/admin/processos")
            .WithTags("Processes")
            .RequireAuthorization(policy => policy.RequireRole(RoleNames.Admin));
        admin.MapGet("/", ListAsync);
        admin.MapGet("/{id:guid}/foto", (Guid id, AppDbContext db, MediaStorage storage, CancellationToken ct) =>
            GetImageAsync(id, db, storage, c => c.PhotoKey, ct));
        admin.MapGet("/{id:guid}/print", (Guid id, AppDbContext db, MediaStorage storage, CancellationToken ct) =>
            GetImageAsync(id, db, storage, c => c.ScreenshotKey, ct));
        admin.MapDelete("/{id:guid}", DeleteAsync);
    }

    private static async Task<Created<CreateCaptureResponse>> CreateAsync(HttpContext http, AppDbContext db)
    {
        var userAgent = http.Request.Headers.UserAgent.ToString();
        var capture = new AccessCapture
        {
            Ip = http.Connection.RemoteIpAddress?.ToString() ?? "",
            DeviceType = DeviceLabel.From(userAgent),
            UserAgent = userAgent.Length > 500 ? userAgent[..500] : userAgent,
        };
        db.AccessCaptures.Add(capture);
        await db.SaveChangesAsync();
        return TypedResults.Created($"/api/processos/{capture.Id}", new CreateCaptureResponse(capture.Id));
    }

    private static async Task<Results<NoContent, NotFound>> UpdateLocationAsync(
        Guid id, LocationRequest request, AppDbContext db, CancellationToken ct)
    {
        var capture = await db.AccessCaptures.FindAsync([id], ct);
        if (capture is null) return TypedResults.NotFound();

        capture.Latitude = InRange(request.Latitude, -90, 90);
        capture.Longitude = InRange(request.Longitude, -180, 180);
        capture.LocationAccuracy = capture.Latitude is null ? null : request.Accuracy;
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    /// <summary>Guarda a imagem enviada, ou simplesmente confirma o recebimento quando a permissão foi recusada.</summary>
    private static async Task<Results<NoContent, NotFound, ProblemHttpResult>> UpdateImageAsync(
        Guid id,
        IFormFile? image,
        AppDbContext db,
        MediaStorage storage,
        ILogger<AccessCapture> logger,
        Func<AccessCapture, string?> currentKey,
        Action<AccessCapture, string> setKey,
        CancellationToken ct)
    {
        var capture = await db.AccessCaptures.FindAsync([id], ct);
        if (capture is null) return TypedResults.NotFound();

        if (image is not null)
        {
            var (key, problem) = await SaveImageAsync(image, storage, logger);
            if (problem is not null) return problem;
            var oldKey = currentKey(capture);
            setKey(capture, key!);
            await db.SaveChangesAsync(ct);
            if (oldKey is not null) await storage.TryDeleteAsync(oldKey);
        }
        return TypedResults.NoContent();
    }

    private static async Task<(string? Key, ProblemHttpResult? Problem)> SaveImageAsync(
        IFormFile image, MediaStorage storage, ILogger logger)
    {
        if (await JpegUpload.FindProblemAsync(image) is { } problem)
        {
            return (null, TypedResults.Problem(problem, statusCode: StatusCodes.Status400BadRequest));
        }
        var key = $"processos/{Guid.NewGuid():N}.jpg";
        var failure = await PostEndpoints.UploadAsync(key, image, storage, logger);
        return failure is null ? (key, null) : (null, failure);
    }

    private static double? InRange(double? value, double min, double max) =>
        value is { } v && v >= min && v <= max ? v : null;

    private static Task<List<AccessCaptureResponse>> ListAsync(AppDbContext db, CancellationToken ct) =>
        db.AccessCaptures
            .OrderByDescending(c => c.CreatedAt)
            .Take(500)
            .Select(c => new AccessCaptureResponse(
                c.Id, c.CreatedAt, c.Ip, c.DeviceType, c.UserAgent,
                c.Latitude, c.Longitude, c.LocationAccuracy,
                c.PhotoKey != null, c.ScreenshotKey != null))
            .ToListAsync(ct);

    private static async Task<Results<RedirectHttpResult, NotFound>> GetImageAsync(
        Guid id, AppDbContext db, MediaStorage storage, Func<AccessCapture, string?> select, CancellationToken ct)
    {
        var capture = await db.AccessCaptures.FindAsync([id], ct);
        var key = capture is null ? null : select(capture);
        return key is null || !storage.IsConfigured
            ? TypedResults.NotFound()
            : TypedResults.Redirect(await storage.GetTemporaryUrlAsync(key, ImageUrlDuration));
    }

    private static async Task<Results<NoContent, NotFound>> DeleteAsync(
        Guid id, AppDbContext db, MediaStorage storage, CancellationToken ct)
    {
        var capture = await db.AccessCaptures.FindAsync([id], ct);
        if (capture is null) return TypedResults.NotFound();

        db.AccessCaptures.Remove(capture);
        await db.SaveChangesAsync(ct);
        if (capture.PhotoKey is not null) await storage.TryDeleteAsync(capture.PhotoKey);
        if (capture.ScreenshotKey is not null) await storage.TryDeleteAsync(capture.ScreenshotKey);
        return TypedResults.NoContent();
    }
}
