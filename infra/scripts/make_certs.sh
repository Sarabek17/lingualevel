#!/usr/bin/env bash
# Self-signed sertifikat yaratadi (mikrofon uchun HTTPS majburiy — ARXITEKTURA 11.1).
# Foydalanish:  ./make_certs.sh 192.168.1.100   (server IP yoki hostname)
set -euo pipefail

SERVER_ADDR="${1:-localhost}"
# Papkani AVVAL yaratamiz — toza klonda `infra/nginx/certs/` mavjud emas
# (git bo'sh papkani saqlamaydi), shuning uchun oldin cd qilib bo'lmaydi.
CERTS="$(cd "$(dirname "${BASH_SOURCE[0]}")/../nginx" && pwd)/certs"
mkdir -p "$CERTS"

# IP manzil ham, hostname ham beriladi. openssl `IP.1` maydoniga faqat haqiqiy
# IP qabul qiladi — hostname berilsa u yerga 127.0.0.1 yozamiz.
if [[ "$SERVER_ADDR" =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}$ ]] && [ "$SERVER_ADDR" != "127.0.0.1" ]; then
  IP_LINES=$'IP.1  = '"$SERVER_ADDR"$'
IP.2  = 127.0.0.1'
else
  IP_LINES="IP.1  = 127.0.0.1"
fi

cat > "$CERTS/san.cnf" <<EOF
[req]
distinguished_name = req_distinguished_name
x509_extensions = v3_req
prompt = no
[req_distinguished_name]
CN = $SERVER_ADDR
[v3_req]
subjectAltName = @alt_names
[alt_names]
DNS.1 = $SERVER_ADDR
DNS.2 = localhost
$IP_LINES
EOF

openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
  -keyout "$CERTS/server.key" \
  -out "$CERTS/server.crt" \
  -config "$CERTS/san.cnf"

echo "✅ Sertifikat yaratildi: $CERTS/server.crt"
echo "ℹ️  server.crt ni kursant kompyuterlariga 'ishonchli ildiz sertifikat' sifatida o'rnating,"
echo "   aks holda brauzer ogohlantirish beradi (va mikrofon ishlamasligi mumkin)."
