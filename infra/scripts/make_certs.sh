#!/usr/bin/env bash
# Self-signed sertifikat yaratadi (mikrofon uchun HTTPS majburiy — ARXITEKTURA 11.1).
# Foydalanish:  ./make_certs.sh 192.168.1.100   (server IP yoki hostname)
set -euo pipefail

SERVER_ADDR="${1:-localhost}"
CERTS="$(cd "$(dirname "${BASH_SOURCE[0]}")/../nginx/certs" && pwd)"
mkdir -p "$CERTS"

cat > "$CERTS/san.cnf" <<EOF
[req]
distinguished_name = req
x509_extensions = v3_req
prompt = no
[req_distinguished_name]
CN = $SERVER_ADDR
[v3_req]
subjectAltName = @alt_names
[alt_names]
DNS.1 = $SERVER_ADDR
DNS.2 = localhost
IP.1  = $SERVER_ADDR
EOF

openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
  -keyout "$CERTS/server.key" \
  -out "$CERTS/server.crt" \
  -config "$CERTS/san.cnf"

echo "✅ Sertifikat yaratildi: $CERTS/server.crt"
echo "ℹ️  server.crt ni kursant kompyuterlariga 'ishonchli ildiz sertifikat' sifatida o'rnating,"
echo "   aks holda brauzer ogohlantirish beradi (va mikrofon ishlamasligi mumkin)."
