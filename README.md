# jcf.postai
Post AI

## Estrutura

- `src/frontend`: React + TypeScript (Vite) e Tailwind CSS, servido por nginx, que também encaminha `/api` ao backend
- `src/backend`: API ASP.NET Core (.NET 10)
- `docker-compose.yml`: frontend, backend e Postgres

## Executar

Copie `.env.example` para `.env`, defina a senha do Postgres, o e-mail e a senha do administrador e a chave `INSTAGRAM_TOKEN_KEY` e rode:

```
docker compose up -d --build
```

Aplicação: http://localhost:8080. Status da API e do banco: http://localhost:8080/api/health.

Swagger: http://localhost:8080/swagger (só com `ASPNETCORE_ENVIRONMENT=Development`, como no `.env.example`). Fora dos containers: http://localhost:5107/swagger. Para testar endpoints protegidos, clique em **Authorize** e informe o e-mail em `username` e a senha em `password`.

Área do usuário: http://localhost:8080/app, para onde vão os usuários sem acesso ao admin depois do login.

Admin: http://localhost:8080/login, com `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Esse usuário é criado na primeira execução; mudar o `.env` depois não altera a senha dele. A senha precisa ter pelo menos 12 caracteres.

## Enviar stories para o Instagram

1. **Conta:** precisa ser profissional (Empresa ou Criador de conteúdo).
2. **Token:** em https://developers.facebook.com, crie um app com o caso de uso "Gerenciar mensagens e conteúdo no Instagram". Em Casos de uso > Personalizar > "Configuração da API com login unificado", conecte um portfólio empresarial, crie uma configuração com `instagram_basic` e `instagram_content_publish`, adicione a conta como testadora, aceite o convite no Instagram e gere o token. O token do login do Instagram (começa com `IG`) também é aceito.
3. **Armazenamento:** crie um bucket privado no Cloudflare R2 ou no Amazon S3 e uma chave que possa ler, gravar e apagar objetos só nele. Preencha as variáveis `STORAGE_*` do `.env` e rode `docker compose up -d`.
4. **Conexão:** em Instagram > Perfil, cadastre a conta e cole o token.
5. **Envio:** em Instagram > Post Story, escolha o perfil e a imagem.

A Meta baixa a imagem do bucket por um link que vale 15 minutos, e o arquivo é apagado depois do envio. A validade do token do login unificado é a da configuração criada no painel da Meta; quando ele vencer, gere outro. O do login do Instagram vale 60 dias e é renovado ao enviar um story, se tiver mais de 7 dias.

## Desenvolvimento sem containers

Suba só o banco com `docker compose up -d db` e informe a conexão ao backend uma única vez:

```
cd src/backend
dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Port=5433;Database=postai;Username=postai;Password=SUA_SENHA"
dotnet user-secrets set "Instagram:TokenKey" "CHAVE_GERADA_COM_OPENSSL_RAND_BASE64_32"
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
