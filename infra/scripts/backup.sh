#!/usr/bin/env bash
# DB dump + media zaxira. cron/scheduler orqali kuniga ishga tushiring.
# Foydalanish:  ./backup.sh /path/to/backup/disk
set -euo pipefail

DEST="${1:?Zaxira papkasini ko'rsating: ./backup.sh /mnt/backup}"
STAMP="$(date +%Y%m%d_%H%M%S)"
OUT="$DEST/englishteacher_$STAMP"
mkdir -p "$OUT"

echo "==> PostgreSQL dump"
docker compose exec -T postgres pg_dump -U "${POSTGRES_USER:-et}" "${POSTGRES_DB:-englishteacher}" \
  | gzip > "$OUT/db.sql.gz"

echo "==> Media zaxirasi"
docker run --rm -v englishteacher_media:/media -v "$OUT":/backup alpine \
  tar czf /backup/media.tar.gz -C /media .

echo "✅ Zaxira tayyor: $OUT"
