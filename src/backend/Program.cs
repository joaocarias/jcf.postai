using Npgsql;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException("ConnectionStrings:Default não configurada.");

builder.Services.AddOpenApi();
builder.Services.AddNpgsqlDataSource(connectionString);

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi("/swagger/{documentName}/swagger.json");
    app.UseSwaggerUI(options => options.SwaggerEndpoint("/swagger/v1/swagger.json", "Post AI v1"));
}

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

app.Run();
