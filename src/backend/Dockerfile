# Uma imagem por executável: target "api" ou "worker".
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS source
WORKDIR /src
COPY Jcf.PostAI.Core/Jcf.PostAI.Core.csproj Jcf.PostAI.Core/
COPY Jcf.PostAI.Api/Jcf.PostAI.Api.csproj Jcf.PostAI.Api/
COPY Jcf.PostAI.Worker/Jcf.PostAI.Worker.csproj Jcf.PostAI.Worker/
RUN dotnet restore Jcf.PostAI.Api && dotnet restore Jcf.PostAI.Worker
COPY Jcf.PostAI.Core Jcf.PostAI.Core

FROM source AS build-api
COPY Jcf.PostAI.Api Jcf.PostAI.Api
RUN dotnet publish Jcf.PostAI.Api -c Release -o /app --no-restore /p:UseAppHost=false

FROM source AS build-worker
COPY Jcf.PostAI.Worker Jcf.PostAI.Worker
RUN dotnet publish Jcf.PostAI.Worker -c Release -o /app --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/runtime:10.0 AS worker
WORKDIR /app
COPY --from=build-worker /app .
USER $APP_UID
ENTRYPOINT ["dotnet", "Jcf.PostAI.Worker.dll"]

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS api
WORKDIR /app
COPY --from=build-api /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Jcf.PostAI.Api.dll"]
