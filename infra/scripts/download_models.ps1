# Modellarni INTERNET BOR Windows mashinada yuklab, infra\models\ ga yig'adi.
$ErrorActionPreference = "Stop"
$Here   = Split-Path -Parent $PSScriptRoot
$Models = Join-Path $Here "models"
New-Item -ItemType Directory -Force -Path "$Models\ollama","$Models\whisper","$Models\piper" | Out-Null

$LlmModel = if ($env:LLM_MODEL) { $env:LLM_MODEL } else { "llama3.2:3b" }  # CPU default
Write-Host "==> 1/3 Ollama LLM ($LlmModel)"
if (Get-Command ollama -ErrorAction SilentlyContinue) {
    $env:OLLAMA_MODELS = "$Models\ollama"
    ollama pull $LlmModel
} else {
    Write-Warning "'ollama' topilmadi. https://ollama.com dan o'rnating."
}

Write-Host "==> 2/3 Piper ovozi (en_US-lessac-medium)"
$PiperBase = "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium"
Invoke-WebRequest "$PiperBase/en_US-lessac-medium.onnx"      -OutFile "$Models\piper\en_US-lessac-medium.onnx"
Invoke-WebRequest "$PiperBase/en_US-lessac-medium.onnx.json" -OutFile "$Models\piper\en_US-lessac-medium.onnx.json"

$WhisperModel = if ($env:WHISPER_MODEL) { $env:WHISPER_MODEL } else { "small" }  # CPU default
Write-Host "==> 3/3 faster-whisper ($WhisperModel)"
if (Get-Command python -ErrorAction SilentlyContinue) {
    $env:HF_HOME = "$Models\whisper"
    python -c "from faster_whisper import WhisperModel; WhisperModel('$WhisperModel', device='cpu', compute_type='int8'); print('keshlandi')"
} else {
    Write-Warning "python topilmadi — whisper modelini qo'lda yuklang."
}

Write-Host "✅ Tayyor. 'infra\models' papkasini offline serverga ko'chiring."
