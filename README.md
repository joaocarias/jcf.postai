# jcf.postai
Post AI

## Estrutura

- `src/frontend`: React + TypeScript (Vite) e Tailwind CSS, servido por nginx, que também encaminha `/api` ao backend
- `src/backend`: solução .NET 10 (`Jcf.PostAI.slnx`)
  - `Jcf.PostAI.Api`: API ASP.NET Core
  - `Jcf.PostAI.Worker`: processo que publica os stories e os pins das campanhas
  - `Jcf.PostAI.Core`: o que os dois usam, como banco, regras de campanha, Instagram, Pinterest e armazenamento
  - `Jcf.PostAI.Tests`: testes
- `docker-compose.yml`: frontend, backend (a API), worker e Postgres

## Executar

Copie `.env.example` para `.env`, defina a senha do Postgres, o e-mail e a senha do administrador e a chave `INSTAGRAM_TOKEN_KEY` e rode:

```
docker compose up -d --build
```

Aplicação: http://localhost:8080. Status da API e do banco: http://localhost:8080/api/health.

Swagger: http://localhost:8080/swagger (só com `ASPNETCORE_ENVIRONMENT=Development`, como no `.env.example`). Fora dos containers: http://localhost:5107/swagger. Para testar endpoints protegidos, clique em **Authorize** e informe o e-mail em `username` e a senha em `password`.

Área do usuário: http://localhost:8080/app, para onde vão os usuários sem acesso ao admin depois do login.

Admin: http://localhost:8080/login, com `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Esse usuário é criado na primeira execução; mudar o `.env` depois não altera a senha dele. A senha precisa ter pelo menos 12 caracteres.

Para rodar em um servidor na AWS, com HTTPS e cópia diária do banco, veja [docs/aws.md](docs/aws.md).

## Enviar stories para o Instagram

1. **Conta:** precisa ser profissional (Empresa ou Criador de conteúdo).
2. **Token:** em https://developers.facebook.com, crie um app com o caso de uso "Gerenciar mensagens e conteúdo no Instagram". Em Casos de uso > Personalizar > "Configuração da API com login unificado", conecte um portfólio empresarial, crie uma configuração com `instagram_basic` e `instagram_content_publish`, adicione a conta como testadora, aceite o convite no Instagram e gere o token. O token do login do Instagram (começa com `IG`) também é aceito.
3. **Armazenamento:** crie um bucket privado no Cloudflare R2 ou no Amazon S3 e uma chave que possa ler, gravar e apagar objetos só nele. Preencha as variáveis `STORAGE_*` do `.env` e rode `docker compose up -d`.
4. **Conexão:** em Instagram > Perfil, cadastre a conta e cole o token.
5. **Envio avulso:** em Instagram > Post Story, escolha o perfil e a imagem.
6. **Envio automático:** em Instagram > Stories, adicione as imagens e, em Instagram > Campanhas, crie e habilite uma campanha.

A Meta baixa a imagem do bucket por um link que vale 15 minutos, e o arquivo de um envio avulso é apagado em seguida; os das campanhas ficam guardados. A validade do token do login unificado é a da configuração criada no painel da Meta; quando ele vencer, gere outro. O do login do Instagram vale 60 dias e é renovado ao enviar um story, se tiver mais de 7 dias.

## Enviar pins para o Pinterest

1. **App:** com uma conta comercial do Pinterest, crie um app em https://developers.pinterest.com/apps/ e espere a aprovação do acesso Trial.
2. **Endereço de volta:** no app, em Redirect URIs, cadastre `http://localhost:8080/app/pinterest/conectar` ou, em um servidor, o mesmo caminho no seu domínio com https. Precisa ser idêntico a `PINTEREST_REDIRECT_URI`.
3. **Servidor:** preencha `PINTEREST_APP_ID` e `PINTEREST_APP_SECRET` no `.env` e rode `docker compose up -d`. O armazenamento `STORAGE_*` é o mesmo dos stories.
4. **Conexão:** em Pinterest > Perfil, cadastre a conta, clique em "Conectar com o Pinterest" e autorize.
5. **Envio avulso:** em Pinterest > Post Pin, escolha a pasta e a imagem e informe o link de afiliado e os textos. Para guardar um pin completo e publicar depois, use Pinterest > Pins > Novo pin, que não exige a conta conectada.
6. **Envio automático:** em Pinterest > Pins, adicione as imagens, coloque o link de afiliado e revise o título de cada uma (começa com o nome do arquivo) e, em Pinterest > Campanhas, crie e habilite uma campanha.

Com o acesso Trial, os pins criados pelo app só aparecem para quem os criou. Para que todos vejam, peça o acesso Standard no site do Pinterest. O acesso à conta vale 30 dias e é renovado ao enviar um pin ou abrir as pastas, se tiver mais de 7 dias; depois de 60 dias sem uso, é preciso conectar de novo.

## Cadastrar pins por outro programa

Preencha no `.env` a chave `INTEGRATION_PINS_KEY` (`openssl rand -hex 32`) e o e-mail de quem será dono dos pins em `INTEGRATION_PINS_USER_EMAIL` e rode `docker compose up -d`. A chave só cadastra pins; não lê dados nem acessa outros endereços.

```
curl http://localhost:8080/api/integrations/pins \
  -H "Authorization: Bearer $INTEGRATION_PINS_KEY" \
  -F image=@pin.jpg \
  --form-string "title=Título do pin" \
  --form-string "description=Descrição com as #tags no fim" \
  --form-string "link=https://meli.la/exemplo" \
  --form-string "altText=O que aparece na imagem" \
  --form-string "campaign=Nome da campanha"
```

- Obrigatórios: `image` (JPEG de até 8 MB), `title` e `link`.
- Sem `campaign`, o pin só fica guardado em Pinterest > Pins. Com o nome de uma campanha do Pinterest, ele entra no fim da lista e sai no horário dela, se ela estiver habilitada.
- Responde 201 com o `id`, 400 com os campos a corrigir, 401 se a chave estiver errada e 409 se já houver um pin com o mesmo título e link.

## Campanhas

O worker roda em um container próprio e usa o mesmo banco da API. Ele verifica as campanhas a cada minuto e publica quando há um story ou pin devido. As regras de status, prioridade e horário estão em `Jcf.PostAI.Core/Campaigns/CampaignRules.cs`, no fuso America/Fortaleza:

- Em cada perfil, publica só a campanha habilitada, dentro do período e do horário, que foi criada por último.
- O próximo envio sai depois do intervalo dela, contado da última publicação automática do perfil. Envios avulsos não mudam essa conta.
- Na ordem aleatória, o próximo é sorteado entre os que ainda não saíram na volta; nenhum se repete antes de todos saírem.
- Um story ou pin que o perfil publicou nas últimas 24 horas por outra campanha, ou por envio avulso, fica para o fim da volta da campanha que o tem, e só sai depois dos outros dela. Se todos estiverem nessa situação, a ordem normal vale.
- Um horário com mais de 15 minutos de atraso, por exemplo com o computador desligado, sai assim que o worker voltar, uma vez só, e os seguintes contam o intervalo a partir dele. Um envio que falha é tentado mais uma vez depois de um minuto, exceto se o token venceu, se a conta atingiu o limite ou se a rede não confirmou a publicação, caso em que repetir poderia duplicá-la. Se falhar de novo, o próximo envio sai no horário seguinte, com o item seguinte da lista.
- No Instagram, a lista recomeça depois do último story. No Pinterest, cada pin sai uma vez e a campanha fica Concluída, a menos que a repetição esteja marcada. Um pin recusado volta no fim da lista; um sem confirmação, não.
- Todo envio fica registrado em Envios, no menu de cada rede. O admin pode pausar tudo em Administrativo > Envios.

O worker precisa estar ligado nos horários das campanhas. Para acompanhar: `docker compose logs -f worker`. Parar só ele (`docker compose stop worker`) interrompe os envios automáticos sem derrubar o site.

## Testes

```
dotnet test src/backend/Jcf.PostAI.slnx
```

## Desenvolvimento sem containers

Suba só o banco com `docker compose up -d db` e informe a configuração uma única vez; ela vale para a API e para o worker:

```
cd src/backend/Jcf.PostAI.Api
dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Port=5433;Database=postai;Username=postai;Password=SUA_SENHA"
dotnet user-secrets set "Instagram:TokenKey" "CHAVE_GERADA_COM_OPENSSL_RAND_BASE64_32"
dotnet user-secrets set "Admin:Email" "admin@postai.local"
dotnet user-secrets set "Admin:Password" "SUA_SENHA_DE_ADMIN"
dotnet run
```

Para publicar as campanhas, rode `dotnet run` também em `src/backend/Jcf.PostAI.Worker`, com o container `worker` parado.

Em outro terminal, rode `npm install` e `npm run dev` em `src/frontend`.

As migrations são aplicadas quando a API inicia; o worker espera por elas. Para criar uma nova, em `src/backend`:

```
dotnet tool restore
dotnet ef migrations add NomeDaMudanca -p Jcf.PostAI.Core -s Jcf.PostAI.Api -o Data/Migrations
```
