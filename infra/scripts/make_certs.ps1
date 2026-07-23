# Self-signed sertifikat (Windows). Foydalanish:  .\make_certs.ps1 192.168.1.100
param([string]$ServerAddr = "localhost")
$ErrorActionPreference = "Stop"
$Certs = Join-Path (Split-Path -Parent $PSScriptRoot) "nginx\certs"
New-Item -ItemType Directory -Force -Path $Certs | Out-Null

# PowerShell New-SelfSignedCertificate (Windows 10/11)
$cert = New-SelfSignedCertificate `
    -DnsName $ServerAddr, "localhost" `
    -CertStoreLocation "Cert:\LocalMachine\My" `
    -NotAfter (Get-Date).AddYears(10) `
    -KeyExportPolicy Exportable

$pwd = ConvertTo-SecureString -String "changeit" -Force -AsPlainText
$pfx = Join-Path $Certs "server.pfx"
Export-PfxCertificate -Cert $cert -FilePath $pfx -Password $pwd | Out-Null

Write-Host "✅ PFX yaratildi: $pfx"
Write-Host "ℹ️  Nginx uchun PEM (server.crt/server.key) ga aylantirish kerak. openssl bilan:"
Write-Host "   openssl pkcs12 -in server.pfx -clcerts -nokeys -out server.crt"
Write-Host "   openssl pkcs12 -in server.pfx -nocerts -nodes -out server.key"
Write-Host "ℹ️  server.crt ni kursant kompyuterlariga ishonchli ildiz sifatida o'rnating."
