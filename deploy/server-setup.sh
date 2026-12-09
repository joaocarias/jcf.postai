#!/usr/bin/env bash
# Prepara um Ubuntu 24.04 novo: Docker, memória de apoio e a cópia diária do banco.
# Uso, no servidor, depois de clonar o repositório: sudo deploy/server-setup.sh
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Rode com sudo." >&2; exit 1; }
repo="$(cd "$(dirname "$0")/.." && pwd)"
user="${SUDO_USER:-ubuntu}"

apt-get update -qq
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq docker.io docker-compose-v2 git gzip
systemctl enable --now docker
usermod -aG docker "$user"

# 2 GB de memória é pouco para compilar a API e o site; o arquivo de troca evita falta de memória.
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# Cópia do banco todo dia às 03:30 UTC, com registro em /var/log/postai-backup.log.
cat > /etc/cron.d/postai-backup <<EOF
30 3 * * * $user cd $repo && deploy/backup.sh >> /var/log/postai-backup.log 2>&1
EOF
touch /var/log/postai-backup.log && chown "$user" /var/log/postai-backup.log
echo "Pronto. Saia e entre de novo no terminal para o grupo docker valer."
