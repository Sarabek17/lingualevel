#!/usr/bin/env bash
# Bir buyruqli boshlang'ich sozlash (dev/demo). Klient uchun qulay.
# Foydalanish:  ./bootstrap.sh            (fake AI bilan, GPU'siz)
set -euo pipefail
cd "$(dirname "$0")"

[ -f .env ] || { cp .env.example .env; echo "[INFO] .env yaratildi — parollarni tahrirlang!"; }

COMPOSE="docker compose -f docker-compose.yml -f docker-compose.dev.yml"

echo "==> Postgres va Redis ko'tarilmoqda..."
$COMPOSE up -d postgres redis
sleep 6

echo "==> Jadvallar, nishonlar, admin va demo kontent..."
$COMPOSE run --rm api python -m scripts.init_db
$COMPOSE run --rm api python -m scripts.seed_badges
$COMPOSE run --rm api python -m scripts.create_admin admin "Administrator" "${ADMIN_PASS:-admin123}"
$COMPOSE run --rm api python -m scripts.seed_demo

echo ""
echo "[OK] Tayyor! Ishga tushirish:"
echo "     cd infra && $COMPOSE up"
echo "     Backend:  http://localhost:8000/api/docs"
echo "     Admin:    login=admin  parol=${ADMIN_PASS:-admin123}"
echo "     Frontend: cd frontend && npm install && npm run dev"
