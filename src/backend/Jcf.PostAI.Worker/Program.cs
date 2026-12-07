using Jcf.PostAI.Core;
using Jcf.PostAI.Core.Publishing;
using Jcf.PostAI.Worker;

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddCore(builder.Configuration);
builder.Services.AddHostedService<CampaignWorker>();
// Tempo para terminar um envio em andamento. O stop_grace_period do docker-compose.yml precisa ser maior.
builder.Services.Configure<HostOptions>(options => options.ShutdownTimeout = TimeSpan.FromMinutes(3));

var host = builder.Build();

// Falha já na inicialização se a chave estiver ausente ou inválida.
host.Services.GetRequiredService<TokenProtector>();

host.Run();
