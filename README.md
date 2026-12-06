# jcf.postai
Post AI

## Estrutura

- `src/frontend`: React + TypeScript (Vite), servido por nginx, que também encaminha `/api` ao backend
- `src/backend`: API ASP.NET Core (.NET 10)
- `docker-compose.yml`: frontend, backend e Postgres

## Executar

Copie `.env.example` para `.env`, defina a senha do Postgres e rode:

```
docker compose up -d --build
```

Aplicação: http://localhost:8080. Status da API e do banco: http://localhost:8080/api/health.

Swagger: http://localhost:8080/swagger (só com `ASPNETCORE_ENVIRONMENT=Development`, como no `.env.example`). Fora dos containers: http://localhost:5107/swagger.

## Desenvolvimento sem containers

Suba só o banco com `docker compose up -d db` e informe a conexão ao backend uma única vez:

```
cd src/backend
dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Port=5433;Database=postai;Username=postai;Password=SUA_SENHA"
dotnet run
```

Em outro terminal, rode `npm install` e `npm run dev` em `src/frontend`.
