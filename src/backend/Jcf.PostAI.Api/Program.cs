using System.Threading.RateLimiting;
using Jcf.PostAI.Api;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Api.Campaigns;
using Jcf.PostAI.Api.Data;
using Jcf.PostAI.Api.Instagram;
using Jcf.PostAI.Api.Pinterest;
using Jcf.PostAI.Api.Posts;
using Jcf.PostAI.Api.Processes;
using Jcf.PostAI.Api.Profiles;
using Jcf.PostAI.Api.Publications;
using Jcf.PostAI.Api.Swagger;
using Jcf.PostAI.Api.Users;
using Jcf.PostAI.Core;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Publishing;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCore(builder.Configuration);
builder.Services.AddValidation();
builder.Services.AddDataProtection()
    .SetApplicationName("jcf.postai")
    .PersistKeysToDbContext<AppDbContext>();

// No Docker o backend só é acessível pelo nginx, então os proxies da cadeia são confiáveis.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
    // Em servidores há dois saltos (Caddy e depois nginx) antes do backend; o padrão (1) para no
    // primeiro e fica com o IP do Caddy, não o de quem acessou.
    options.ForwardLimit = 2;
});

builder.Services.AddAuthorization();
builder.Services.AddIdentity<User, IdentityRole<Guid>>(options =>
    {
        options.User.RequireUniqueEmail = true;
        // O nome de usuário é o e-mail, que aceita mais caracteres que o padrão do Identity.
        options.User.AllowedUserNameCharacters = "";

        // Exige tamanho em vez de misturar tipos de caracteres.
        options.Password.RequiredLength = 12;
        options.Password.RequireDigit = false;
        options.Password.RequireLowercase = false;
        options.Password.RequireUppercase = false;
        options.Password.RequireNonAlphanumeric = false;

        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
    })
    .AddEntityFrameworkStores<AppDbContext>()
    .AddErrorDescriber<PortugueseIdentityErrorDescriber>()
    .AddDefaultTokenProviders();
// Prazo para uma sessão aberta perceber exclusão, troca de senha ou mudança de perfil.
builder.Services.Configure<SecurityStampValidatorOptions>(options =>
    options.ValidationInterval = TimeSpan.FromMinutes(1));
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "postai.session";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.ExpireTimeSpan = TimeSpan.FromHours(8);
    options.SlidingExpiration = true;
    // É uma API: responde com o status em vez de redirecionar para uma página de login.
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});

PinIntegrationAuth.Add(builder.Services);

if (builder.Environment.IsDevelopment())
{
    builder.Services.AddSwaggerWithLogin();
}

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(AuthEndpoints.LoginRateLimit, http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
    options.AddPolicy(ProcessEndpoints.CaptureRateLimit, http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();

// Falha já na inicialização se a chave estiver ausente ou inválida.
app.Services.GetRequiredService<TokenProtector>();

await app.InitializeDatabaseAsync();

app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.MapSwaggerWithLogin();
}

app.UseNetworkRoute();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.UseNetworkPermission();

app.MapGet("/api/health", async (NpgsqlDataSource db, ILogger<Program> logger, CancellationToken ct) =>
{
    try
    {
        await using var command = db.CreateCommand("SELECT 1");
        await command.ExecuteScalarAsync(ct);
        return Results.Ok(new { api = "ok", database = "ok" });
    }
    catch (Exception ex) when (ex is NpgsqlException or TimeoutException)
    {
        logger.LogError(ex, "Falha ao conectar no Postgres");
        return Results.Json(new { api = "ok", database = "error" }, statusCode: StatusCodes.Status503ServiceUnavailable);
    }
})
.WithName("GetHealth");

app.MapAuthEndpoints();
app.MapUserEndpoints();
app.MapProfileEndpoints();
app.MapInstagramConnectionEndpoints();
app.MapPinterestEndpoints();
app.MapPinCreationEndpoints();
app.MapPostEndpoints();
app.MapCampaignEndpoints();
app.MapPublishPostEndpoints();
app.MapPublicationEndpoints();
app.MapProcessEndpoints();

app.Run();
