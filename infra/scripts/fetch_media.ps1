# ALC audio fayllarini (164 ta mp3, ~372 MB) GitHub Release'dan yuklab oladi.
# Fayllar git repozitoriyasida saqlanmaydi - ular relizga zip qilib biriktirilgan.
#
# Foydalanish:  powershell -ExecutionPolicy Bypass -File infra\scripts\fetch_media.ps1 [tag]
param([string]$Tag = "v1.0.0")
$ErrorActionPreference = "Stop"

$Repo = if ($env:MEDIA_REPO) { $env:MEDIA_REPO } else { "Sarabek17/lingualevel" }
$Root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$Dest = Join-Path $Root "alc_media"
$Url  = "https://github.com/$Repo/releases/download/$Tag/alc_media.zip"

$have = @(Get-ChildItem -Path $Dest -Filter *.mp3 -ErrorAction SilentlyContinue).Count
if ($have -ge 164) {
    Write-Host "[OK] Audio allaqachon joyida: $have ta mp3 -> $Dest"
    exit 0
}

$tmp = Join-Path $env:TEMP "alc_media_$(Get-Random).zip"
Write-Host "[1/3] Yuklab olinmoqda: $Url"
$ProgressPreference = "SilentlyContinue"   # Invoke-WebRequest'ni ~10x tezlashtiradi
Invoke-WebRequest -Uri $Url -OutFile $tmp -UseBasicParsing

Write-Host "[2/3] Ochilmoqda -> $Dest"
if (-not (Test-Path $Dest)) { New-Item -ItemType Directory -Path $Dest | Out-Null }
Expand-Archive -Path $tmp -DestinationPath $Dest -Force
Remove-Item $tmp -Force

$count = @(Get-ChildItem -Path $Dest -Filter *.mp3).Count
Write-Host "[3/3] Tayyor: $count ta mp3 fayl."
if ($count -lt 164) { Write-Warning "164 ta kutilgan edi, $count ta topildi." }
