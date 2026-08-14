# CLAUDE.md — agent uchun loyiha qo'llanmasi

LinguaLevel Pro — internetsiz (LAN) ishlaydigan ingliz tili o'rgatish platformasi.

## ⚡ Eng ko'p uchraydigan vazifa: o'rnatish

Foydalanuvchi «o'rnat», «install», «serverga qo'y» desa — **[docs/ORNATISH_CLAUDE.md](./docs/ORNATISH_CLAUDE.md)**
runbook'ini boshidan oxirigacha bajar. U qadam-baqadam, har qadamda tekshiruvi bilan yozilgan.

## Til

Foydalanuvchi va mijoz o'zbekcha gapiradi — **javoblarni, commit xabarlarini va
interfeys matnlarini o'zbekcha yoz**. Kod, o'zgaruvchi nomlari va API — inglizcha.

## Avval o'qi

| Fayl | Nima uchun |
|---|---|
| [LOYIHA_REJASI.md](./LOYIHA_REJASI.md) | Talablar, biznes-mantiq |
| [ARXITEKTURA.md](./ARXITEKTURA.md) | Modullar, ma'lumot oqimi, qaror sabablari |
| [docs/DEPLOY.md](./docs/DEPLOY.md) | Server, GPU, backup |
| [TOPSHIRISH.md](./TOPSHIRISH.md) | Nima ishlaydi, nima cheklangan |

## Arxitektura qoidalari

- **Modulli monolit:** `router → service → repository → models`. Qatlamlarni sakrab o'tma.
- Modullar orasidagi bog'lanish: router qatlamida servis kompozitsiyasi **yoki**
  in-process domen hodisalari (`app/core/events.py`).
- **Soft-delete** hamma joyda: `deleted_at` — hech qachon `DELETE` yozma.
- Sof mantiqni **sof funksiyalarga** ajrat (`testing/levels.py`, `path/unlock.py`) —
  ular unit-test bilan qoplanadi.
- To'g'ri javoblar hech qachon API orqali kursantga ketmaydi — baholash faqat serverda.
- **Offline shart:** tashqi CDN, shrift, skript havolasi qo'shma.
  Tekshiruv: `python -m scripts.check_offline`.

## Ishlash tartibi

```bash
# Backend testlari
cd backend && ./.venv/Scripts/python.exe -m pytest tests/unit -q      # DB kerak emas
cd backend && ./.venv/Scripts/python.exe -m pytest -q                 # integration uchun Postgres kerak
cd backend && ./.venv/Scripts/python.exe -m ruff check app tests

# Frontend
cd frontend && npx tsc --noEmit && npm run build
cd frontend && npx playwright test          # e2e — stack ko'tarilgan bo'lishi kerak

# Stack
cd infra && docker compose up -d --build
```

Migratsiya qo'shganda: `alembic revision -m "..."` → `alembic upgrade head` →
**`downgrade` ni ham sinab ko'r**.

## Muhim tafsilotlar

- `get_db` tranzaksiyani `yield` dan keyin commit qiladi, lekin FastAPI teardown'ni
  **javob mijozga ketgandan keyin** bajaradi. Shu sabab `DbCommitMiddleware`
  (`app/core/db.py`) qo'shilgan va `main.py` da **birinchi** ro'yxatga olinadi —
  «yarat → darhol o'qi» poygasini oldini oladi. Uni olib tashlama.
- Daraja imtihoni: bank 100 taga yetmaguncha daraja **qulflanmaydi** (ataylab).
  Qoidalar `app/modules/testing/levels.py` da — sof funksiyalar.
- ALC audio (163 ta mp3, 372 MB) git'da emas — GitHub Release'da
  (`infra/scripts/fetch_media.sh`).
