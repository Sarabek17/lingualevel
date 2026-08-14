#!/usr/bin/env bash
# ALC audio fayllarini (163 ta mp3, ~372 MB) GitHub Release'dan yuklab oladi.
# Fayllar git repozitoriyasida saqlanmaydi — ular relizga zip qilib biriktirilgan.
#
# Foydalanish:  infra/scripts/fetch_media.sh [tag]
# Standart tag: v1.0.0
set -euo pipefail

REPO="${MEDIA_REPO:-Sarabek17/lingualevel}"
TAG="${1:-${MEDIA_TAG:-v1.0.0}}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DEST="$ROOT/alc_media"
URL="https://github.com/$REPO/releases/download/$TAG/alc_media.zip"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

have=$(find "$DEST" -name '*.mp3' 2>/dev/null | wc -l | tr -d ' ')
if [ "$have" -ge 163 ]; then
  echo "[OK] Audio allaqachon joyida: $have ta mp3 -> $DEST"
  exit 0
fi

echo "[1/3] Yuklab olinmoqda: $URL"
if command -v curl >/dev/null 2>&1; then
  curl -fL --progress-bar -o "$TMP/alc_media.zip" "$URL"
elif command -v wget >/dev/null 2>&1; then
  wget -q --show-progress -O "$TMP/alc_media.zip" "$URL"
else
  echo "[XATO] curl ham, wget ham yo'q." >&2
  exit 1
fi

echo "[2/3] Ochilmoqda -> $DEST"
mkdir -p "$DEST"
if command -v unzip >/dev/null 2>&1; then
  unzip -qo "$TMP/alc_media.zip" -d "$DEST"
else
  python3 -c "import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])" \
    "$TMP/alc_media.zip" "$DEST"
fi

count=$(find "$DEST" -name '*.mp3' | wc -l | tr -d ' ')
echo "[3/3] Tayyor: $count ta mp3 fayl."
[ "$count" -ge 163 ] || { echo "[OGOHLANTIRISH] 163 ta kutilgan edi, $count ta topildi." >&2; }
