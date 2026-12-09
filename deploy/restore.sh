#!/usr/bin/env bash
# Restaura no banco a cópia mais recente (ou a indicada) do bucket. Apaga o conteúdo atual do banco.
# Antes: docker compose up -d db   e   docker compose stop backend worker
# Uso: deploy/restore.sh [nome-do-arquivo]
set -euo pipefail
cd "$(dirname "$0")/.."
# Um .env salvo no Windows tem fim de linha CRLF, que entraria nos valores.
set -a; . <(tr -d '\015' < ./.env); set +a
: "${STORAGE_BUCKET:?defina STORAGE_BUCKET no .env}"

aws() {
  docker run --rm -i \
    -e AWS_ACCESS_KEY_ID="$STORAGE_ACCESS_KEY" -e AWS_SECRET_ACCESS_KEY="$STORAGE_SECRET_KEY" \
    -e AWS_DEFAULT_REGION="${STORAGE_REGION:-auto}" -e AWS_EC2_METADATA_DISABLED=true \
    amazon/aws-cli "$@" --endpoint-url "$STORAGE_SERVICE_URL"
}

name="${1:-$(aws s3 ls "s3://$STORAGE_BUCKET/backups/" | awk '{print $4}' | sort | tail -1)}"
[ -n "$name" ] || { echo "Nenhuma cópia encontrada em backups/" >&2; exit 1; }
read -r -p "Restaurar $name e apagar o banco atual? Digite sim: " answer
[ "$answer" = "sim" ] || { echo "Cancelado."; exit 1; }

aws s3 cp "s3://$STORAGE_BUCKET/backups/$name" - | gunzip \
  | docker compose exec -T db psql -v ON_ERROR_STOP=1 -q -U "${POSTGRES_USER:-postai}" -d "${POSTGRES_DB:-postai}"
echo "Banco restaurado de $name"
