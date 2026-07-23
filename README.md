# EnglishTeacher — offline (LAN) ingliz tili platformasi

Kursantlar uchun internetsiz, lokal tarmoqda brauzerda ishlaydigan, Duolingo uslubidagi
(guruhsiz, darslar ketma-ket ochiladi) ingliz tili o'rgatish platformasi. Lokal sun'iy
intellekt bilan Writing/Speaking baholanadi.

- **Talablar va reja:** [LOYIHA_REJASI.md](./LOYIHA_REJASI.md)
- **Arxitektura:** [ARXITEKTURA.md](./ARXITEKTURA.md)
- **Deploy yo'riqnomasi:** [docs/DEPLOY.md](./docs/DEPLOY.md)

## Texnologiya

| Qatlam | Texnologiya |
|---|---|
| Frontend | React + TypeScript + Vite (offline bundle) |
| Backend | FastAPI (modulli monolit) + SQLAlchemy 2.0 async |
| DB / Navbat | PostgreSQL + Redis + Celery (gpu/cpu navbatlar) |
| AI | Ollama (Llama 3.3 8B), faster-whisper, Piper TTS, LanguageTool |
| Deploy | Docker Compose + Nginx (TLS, media streaming) |

## Tez boshlash (dev, GPU'siz — fake AI bilan)

```bash
cd infra
cp .env.example .env          # parollarni o'zgartiring
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d postgres redis
# Backend jadvallari va admin:
docker compose -f docker-compose.yml -f docker-compose.dev.yml run --rm api python -m scripts.init_db
docker compose -f docker-compose.yml -f docker-compose.dev.yml run --rm api python -m scripts.seed_badges
docker compose -f docker-compose.yml -f docker-compose.dev.yml run --rm api python -m scripts.create_admin admin "Administrator" admin123
# Ishga tushirish:
docker compose -f docker-compose.yml -f docker-compose.dev.yml up
```

Backend: http://localhost:8000/api/docs · Frontend (dev): `cd frontend && npm install && npm run dev`

## Ishlab chiqarish (production, GPU'li server)

```bash
# 1) Internet bor mashinada modellarni yuklang:
infra/scripts/download_models.sh          # yoki .ps1 (Windows)
# 2) 'infra/models' papkasini offline serverga ko'chiring
# 3) Serverda sertifikat yarating (mikrofon uchun HTTPS shart):
infra/scripts/make_certs.sh 192.168.1.100
# 4) Ko'taring (GPU bilan):
cd infra && cp .env.example .env   # tahrirlang
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
```

Batafsil: [docs/DEPLOY.md](./docs/DEPLOY.md)

## Loyiha tuzilishi

```
backend/    FastAPI monolit + Celery workerlar (app/modules/*)
frontend/   React SPA (kursant + admin)
infra/      Docker Compose, Nginx, model/sertifikat skriptlari
docs/       Deploy va boshqa hujjatlar
```

## Testlar

```bash
cd backend && pip install -e ".[dev]" && pytest tests/unit -q
```
