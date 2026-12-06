# jcf.postai
Post AI

## Estrutura

- `src/frontend`: React + TypeScript (Vite) e Tailwind CSS, servido por nginx, que também encaminha `/api` ao backend
- `src/backend`: API ASP.NET Core (.NET 10)
- `docker-compose.yml`: frontend, backend e Postgres

## Executar

Copie `.env.example` para `.env`, defina a senha do Postgres, o e-mail e a senha do administrador e rode:

```
docker compose up -d --build
```

Aplicação: http://localhost:8080. Status da API e do banco: http://localhost:8080/api/health.

Swagger: http://localhost:8080/swagger (só com `ASPNETCORE_ENVIRONMENT=Development`, como no `.env.example`). Fora dos containers: http://localhost:5107/swagger. Para testar endpoints protegidos, clique em **Authorize** e informe o e-mail em `username` e a senha em `password`.

Admin: http://localhost:8080/login, com `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Esse usuário é criado na primeira execução; mudar o `.env` depois não altera a senha dele. A senha precisa ter pelo menos 12 caracteres.

## Desenvolvimento sem containers

Suba só o banco com `docker compose up -d db` e informe a conexão ao backend uma única vez:

```
cd src/backend
dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Port=5433;Database=postai;Username=postai;Password=SUA_SENHA"
dotnet user-secrets set "Admin:Email" "admin@postai.local"
dotnet user-secrets set "Admin:Password" "SUA_SENHA_DE_ADMIN"
dotnet run
```

Em outro terminal, rode `npm install` e `npm run dev` em `src/frontend`.

As migrations são aplicadas quando o backend inicia. Para criar uma nova, em `src/backend`:

```
dotnet tool restore
dotnet ef migrations add NomeDaMudanca -o Data/Migrations
```
