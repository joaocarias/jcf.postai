#!/usr/bin/env bash
# Guarda uma cópia do banco no bucket (prefixo backups/). Roda onde houver o docker compose e o .env.
# Uso: deploy/backup.sh
set -euo pipefail
cd "$(dirname "$0")/.."
# Um .env salvo no Windows tem fim de linha CRLF, que entraria nos valores.
set -a; . <(tr -d '\015' < ./.env); set +a
: "${STORAGE_BUCKET:?defina STORAGE_BUCKET no .env}"

name="postai-$(date -u +%Y%m%d-%H%M%S).sql.gz"
docker compose exec -T db pg_dump -U "${POSTGRES_USER:-postai}" --clean --if-exists --no-owner "${POSTGRES_DB:-postai}" \
  | gzip \
  | docker run --rm -i \
      -e AWS_ACCESS_KEY_ID="$STORAGE_ACCESS_KEY" -e AWS_SECRET_ACCESS_KEY="$STORAGE_SECRET_KEY" \
      -e AWS_DEFAULT_REGION="${STORAGE_REGION:-auto}" -e AWS_EC2_METADATA_DISABLED=true \
      amazon/aws-cli s3 cp - "s3://$STORAGE_BUCKET/backups/$name" --endpoint-url "$STORAGE_SERVICE_URL"
echo "Cópia guardada em backups/$name"
