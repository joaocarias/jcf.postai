# Subir o Post AI em um servidor na AWS

Um único servidor EC2 roda tudo com o Docker Compose: banco, API, worker, site e o Caddy, que cuida do HTTPS. As imagens dos stories continuam no bucket (Cloudflare R2). Com o servidor ligado o tempo todo, os envios saem mesmo com o seu computador desligado.

## Antes de começar

- **Conta nova:** o plano gratuito da AWS dá créditos (US$ 100 ao abrir a conta e até US$ 100 a mais ao usar alguns serviços) por até 6 meses. Em conta aberta antes disso, vale o plano antigo, com `t3.micro`. Veja o saldo em **Billing and Cost Management > Credits**.
- **Custo estimado:** um `t3.small` com 20 GB de disco e um IP fixo custa perto de US$ 20 por mês em `us-east-1`. Os créditos cobrem os primeiros meses; depois disso a cobrança é no cartão.
- **Alerta de gasto:** em **Billing > Budgets**, crie um orçamento mensal de US$ 10 com aviso por e-mail.

## 1. Criar o servidor

No console, região **US East (N. Virginia)**, que é a mais barata. Os horários das campanhas seguem Fortaleza, então a região do servidor não muda nada.

1. **EC2 > Launch instance**, nome `postai`.
2. Imagem: **Ubuntu Server 24.04 LTS**.
3. Tipo: **t3.small** (2 GB de memória). O `t3.micro` não dá conta de compilar a API e o site.
4. Par de chaves: **Proceed without a key pair**. O acesso será pelo navegador, com o EC2 Instance Connect.
5. Rede, grupo de segurança novo, com estas regras de entrada:

   | Tipo | Porta | Origem |
   |---|---|---|
   | HTTP | 80 | Anywhere IPv4 |
   | HTTPS | 443 | Anywhere IPv4 |
   | SSH | 22 | Custom, lista `com.amazonaws.us-east-1.ec2-instance-connect` |

   O banco não aparece aí de propósito: ele só escuta dentro do servidor.
6. Disco: **20 GiB gp3**. Launch instance.
7. **EC2 > Elastic IPs > Allocate** e depois **Associate** com a instância. Sem isso o endereço muda a cada reinício e o HTTPS quebra.

O endereço do site será o IP elástico com pontos trocados por traços, mais `.sslip.io`: para o IP `203.0.113.10`, fica `203-0-113-10.sslip.io`. O `sslip.io` é um serviço gratuito que aponta esse nome para o IP. O endereço `ec2-….compute.amazonaws.com` **não serve**: a Let's Encrypt recusa emitir certificado para ele. Anote o IP que aparece em **Endereços IP elásticos**, e não o DNS da instância, que muda ao associar o IP.

## 2. Preparar o servidor

Selecione a instância, **Connect > EC2 Instance Connect > Connect**. No terminal que abrir:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/postai_deploy -N ""
cat ~/.ssh/postai_deploy.pub
```

Copie a linha que apareceu. No GitHub, no repositório, vá em **Settings > Deploy keys > Add deploy key**, cole e **não** marque "Allow write access". Depois:

```bash
cat >> ~/.ssh/config <<'EOF'
Host github.com
  IdentityFile ~/.ssh/postai_deploy
EOF
git clone git@github.com:joaocarias/jcf.postai.git
cd jcf.postai
sudo deploy/server-setup.sh
```

Feche o terminal e abra de novo, para o acesso ao Docker valer.

## 3. Configurar o `.env`

```bash
cd jcf.postai
cp .env.example .env
nano .env
```

| Variável | Valor |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `HTTP_BIND` | `127.0.0.1` |
| `SITE_ADDRESS` | o endereço `…sslip.io` do passo 1 |
| `POSTGRES_PASSWORD` | uma senha nova, gerada com `openssl rand -base64 24` |
| `ADMIN_EMAIL` e `ADMIN_PASSWORD` | os mesmos do `.env` local (só valem em banco vazio) |
| `INSTAGRAM_TOKEN_KEY` | **a mesma do `.env` local**. Com outra, as contas conectadas precisam ser conectadas de novo |
| `STORAGE_*` | os mesmos do `.env` local |
| `PINTEREST_*` e `INTEGRATION_PINS_*` | os mesmos do `.env` local |
| `PINTEREST_REDIRECT_URI` | `https://` + o endereço do site + `/app/pinterest/conectar` |

Acrescente também esta linha, para o `docker compose` já usar o arquivo de servidor:

```
COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml
```

Para sair do `nano`: `Ctrl+O`, `Enter`, `Ctrl+X`.

## 4. Levar os dados do computador para o servidor

A ordem importa: **dois workers em bancos diferentes publicariam o mesmo story duas vezes**.

1. No computador, pare o envio local e guarde a cópia do banco no bucket:

   ```powershell
   docker compose stop worker backend frontend
   bash deploy/backup.sh
   ```

2. No servidor:

   ```bash
   docker compose up -d db
   deploy/restore.sh
   docker compose up -d --build
   ```

   O `restore.sh` pede a confirmação digitando `sim`. A primeira compilação leva alguns minutos.

3. Mantenha o sistema local parado. Para voltar a usá-lo, pare antes o do servidor com `docker compose stop worker`.

## 5. Conferir

- Abra `https://` + o endereço do site. O cadeado deve aparecer e o login deve funcionar.
- `docker compose ps` no servidor: todos os serviços em `running`.
- `docker compose logs --tail 50 worker`: sem erros.
- Em **Envios**, confira se o próximo story sai no horário.

Se o HTTPS não abrir, veja `docker compose logs --tail 40 caddy`. A Let's Encrypt precisa alcançar as portas 80 e 443 do servidor. Se aparecer `rejectedIdentifier`, o endereço não é aceito: confira se o `SITE_ADDRESS` é o `…sslip.io` e rode `docker compose up -d` de novo. O `sslip.io` pode atingir o limite de certificados da Let's Encrypt; o Caddy tenta de novo sozinho, e a saída definitiva é um domínio próprio ou um nome gratuito do DuckDNS.

## Pinterest

Quando o app do Pinterest for criado, cadastre como **Redirect URI** o mesmo valor de `PINTEREST_REDIRECT_URI` e preencha `PINTEREST_APP_ID` e `PINTEREST_APP_SECRET` no `.env` do servidor. Depois: `docker compose up -d backend worker`.

## Dia a dia

| Tarefa | Comando, dentro de `jcf.postai`, no servidor |
|---|---|
| Atualizar o sistema | `git pull && docker compose up -d --build` |
| Ver os registros | `docker compose logs --tail 100 worker` |
| Cópia do banco agora | `deploy/backup.sh` |
| Reiniciar tudo | `docker compose restart` |

- **Cópia automática:** todo dia às 03:30 UTC o servidor guarda um `.sql.gz` no bucket, na pasta `backups/`. As com mais de 30 dias são apagadas na mesma execução, depois que a cópia nova sobe. Para outro prazo, defina `BACKUP_KEEP_DAYS` no `.env`.
- **Reinício do servidor:** o Docker e os serviços sobem sozinhos.
- **Atualizações do Ubuntu:** de tempos em tempos, rode `sudo apt update && sudo apt upgrade` e reinicie na madrugada.
