#!/usr/bin/env bash
# Modellarni INTERNET BOR mashinada yuklab, infra/models/ ga yig'adi.
# Keyin butun 'models' papkasini disk bilan offline serverga ko'chiring.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODELS="$HERE/models"
mkdir -p "$MODELS/ollama" "$MODELS/whisper" "$MODELS/piper"

# CPU server uchun default 3B (tezroq). GPU bo'lsa: LLM_MODEL=llama3.3:8b ./download_models.sh
LLM_MODEL="${LLM_MODEL:-llama3.2:3b}"
echo "==> 1/3 Ollama LLM ($LLM_MODEL)"
if command -v ollama >/dev/null 2>&1; then
  OLLAMA_MODELS="$MODELS/ollama" ollama pull "$LLM_MODEL"
else
  echo "!! 'ollama' topilmadi. https://ollama.com dan o'rnating, keyin qayta ishga tushiring."
fi

echo "==> 2/3 Piper ovozi (en_US-lessac-medium)"
PIPER_BASE="https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium"
curl -L -o "$MODELS/piper/en_US-lessac-medium.onnx"      "$PIPER_BASE/en_US-lessac-medium.onnx"
curl -L -o "$MODELS/piper/en_US-lessac-medium.onnx.json" "$PIPER_BASE/en_US-lessac-medium.onnx.json"

WHISPER_MODEL="${WHISPER_MODEL:-small}"   # CPU uchun small; GPU'da medium
echo "==> 3/3 faster-whisper ($WHISPER_MODEL) — HuggingFace keshiga oldindan yuklash"
if command -v python3 >/dev/null 2>&1; then
  HF_HOME="$MODELS/whisper" WHISPER_MODEL="$WHISPER_MODEL" python3 - <<'PY'
import os
from faster_whisper import WhisperModel
# Yuklab, keshga saqlaydi (offline'da shu keshdan foydalaniladi)
WhisperModel(os.environ["WHISPER_MODEL"], device="cpu", compute_type="int8")
print("faster-whisper keshlandi.")
PY
else
  echo "!! python3 topilmadi — whisper modelini qo'lda yuklang yoki serverda birinchi ishga tushirishda."
fi

echo "✅ Tayyor. 'infra/models' papkasini offline serverga ko'chiring."
