#!/usr/bin/env bash
# Guarda uma cópia do banco no bucket (prefixo backups/) e apaga as com mais de 30 dias.
# Roda onde houver o docker compose e o .env.
# Uso: deploy/backup.sh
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

name="postai-$(date -u +%Y%m%d-%H%M%S).sql.gz"
docker compose exec -T db pg_dump -U "${POSTGRES_USER:-postai}" --clean --if-exists --no-owner "${POSTGRES_DB:-postai}" \
  | gzip \
  | aws s3 cp - "s3://$STORAGE_BUCKET/backups/$name"
echo "Cópia guardada em backups/$name"

# Só depois de a cópia nova ter subido: apaga as que passaram do prazo, pela data que está no nome.
# A política de privacidade informa esse prazo.
keep_days="${BACKUP_KEEP_DAYS:-30}"
limit="$(date -u -d "$keep_days days ago" +%Y%m%d)"
files="$(aws s3 ls "s3://$STORAGE_BUCKET/backups/" < /dev/null | awk '{print $4}' | tr -d '\015')"
for file in $files; do
  # Só os arquivos criados por este script; qualquer outro no mesmo prefixo fica.
  [[ "$file" =~ ^postai-([0-9]{8})-[0-9]{6}\.sql\.gz$ ]] || continue
  if [[ "${BASH_REMATCH[1]}" < "$limit" ]]; then
    aws s3 rm "s3://$STORAGE_BUCKET/backups/$file" < /dev/null > /dev/null
    echo "Cópia antiga apagada: backups/$file"
  fi
done
