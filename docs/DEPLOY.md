# Deploy yo'riqnomasi (offline LAN server)

Bu qo'llanma platformani internetsiz lokal serverga o'rnatishni tushuntiradi.

## 1. Server talablari

| Konfiguratsiya | Tavsiya |
|---|---|
| Minimal (sekin AI) | 4 yadro CPU, 16GB RAM, SSD |
| **Tavsiya** | 8 yadro, 32GB RAM, NVIDIA GPU 12GB (RTX 3060/4060 Ti), 1TB SSD |
| OS | Ubuntu 22.04+ (afzal) yoki Windows + WSL2/Docker Desktop |
| Dasturlar | Docker + Docker Compose. GPU uchun: NVIDIA drayver + Container Toolkit |

## 2. Modellarni tayyorlash (INTERNET BOR mashinada)

```bash
infra/scripts/download_models.sh     # Linux/Mac
infra/scripts/download_models.ps1    # Windows
```

Bu `infra/models/` ichiga yig'adi: Ollama (llama3.3:8b ~5GB), Piper ovozi (~60MB),
faster-whisper (medium ~1.5GB). LanguageTool docker image ichida keladi.
So'ng butun `infra/models` papkasini disk bilan offline serverga ko'chiring.

> GPU'li rejimda Ollama modeli o'z volume'ida (`models`) saqlanadi — birinchi ishga
> tushirishda `docker compose exec ollama ollama pull llama3.3:8b` bilan yuklang yoki
> oldindan ko'chirilgan blob'larni volume'ga joylang.

## 3. HTTPS sertifikati (MUHIM — mikrofon uchun)

Brauzerlar mikrofonni faqat HTTPS'da ochadi. Self-signed sertifikat yarating:

```bash
infra/scripts/make_certs.sh 192.168.1.100   # server IP/hostname
```

`infra/nginx/certs/server.crt` ni **har bir kursant kompyuteriga** "ishonchli ildiz
sertifikat" sifatida o'rnating (aks holda brauzer ogohlantiradi va mikrofon bloklanishi
mumkin). Windows: sertifikatni "Trusted Root Certification Authorities" ga import qiling.

## 4. Ishga tushirish

```bash
cd infra
cp .env.example .env
# .env da: POSTGRES_PASSWORD, JWT_SECRET (uzun tasodifiy), server manzili

# GPU bilan:
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
# GPU'siz (sekin, faqat CPU):
docker compose up -d --build
```

## 5. Boshlang'ich sozlash

```bash
# 1) Jadval sxemasi — PRODUCTION uchun tavsiya: versiyalangan alembic migratsiyasi.
#    Bo'sh bazada barcha jadvallarni yaratadi va alembic_version'ni head'ga qo'yadi,
#    shunda kelajakdagi yangilanishlar `alembic upgrade head` bilan ziddiyatsiz o'tadi.
docker compose exec api alembic upgrade head

# 2) Nishonlar (badge'lar):
docker compose exec api python -m scripts.seed_badges
# 3) Admin foydalanuvchi:
docker compose exec api python -m scripts.create_admin admin "Administrator" "KUCHLI_PAROL"

# 4) ALC o'quv kontenti (30 kitob -> 5 kurs, ~148 dars, o'yin/test/lug'at bilan):
#    Audio uchun repozitoriy ildizidagi `alc_media/` papkasiga mp3 fayllarni
#    ko'chiring (compose ularni konteynerga /app/alc_media sifatida ulaydi).
#    Papka bo'sh bo'lsa import ogohlantirish bilan audiosiz davom etadi.
docker compose exec api python -m scripts.seed_alc
```

> Muqobil (tez dev/demo): `python -m scripts.init_db` — create_all bilan jadval
> yaratadi VA alembic'ni head'ga stamp qiladi (kelajakdagi migratsiyalar buzilmaydi).
> Production'da esa yuqoridagi `alembic upgrade head` afzal.
>
> **Muhim:** `.env` da `ENVIRONMENT=production` bo'lsa, `JWT_SECRET` kuchli bo'lishi
> SHART (kamida 32 bayt; standart/CHANGE_ME emas) — aks holda API ataylab ishga
> tushmaydi (fail-fast). Yarating:
> `python -c "import secrets; print(secrets.token_urlsafe(48))"`

## 6. Tekshirish

- `https://<server-ip>/` — frontend ochilishi kerak
- `https://<server-ip>/api/docs` — API hujjati
- Admin bilan kirib, kurs/dars/test yarating, keyin kursant bilan sinab ko'ring

**Real AI validatsiyasi** (modellar yuklangan va servislar ishga tushgach) — 4 provayderni
bitta buyruq bilan tekshiring:

```bash
docker compose exec worker-cpu python -m scripts.validate_ai
# Kutilgan natija: 4/4 provayder ishlayapti (LanguageTool, Piper, faster-whisper, Ollama)
```

> Bu skript LanguageTool grammatikani, Piper audio yasashni, Whisper transkripsiyani
> (Piper→Whisper round-trip) va Ollama LLM JSON javobini haqiqiy chaqiruv bilan sinaydi.

## 7. Zaxira (backup)

```bash
infra/scripts/backup.sh /mnt/backup_disk     # cron bilan kuniga
```

DB dump + media arxivi tashqi diskka yoziladi. Tiklash: `restore.sh` (DB ni yuklaydi,
media arxivini volume'ga ochadi).

## 8. Offline tekshiruvi (har relizda)

```bash
docker compose exec api python -m scripts.check_offline /app
# frontend uchun:
cd frontend && node -e "require('./scripts/check_offline')" 2>/dev/null || \
  python ../backend/scripts/check_offline.py ./src
```

Tashqi (CDN) havola topilsa — internetsiz muhitda sahifa buziladi, tuzatish shart.

## 8.1. CPU-only server uchun (GPU yo'q)

GPU bo'lmasa ham platforma to'liq ishlaydi, faqat AI sekinroq (baholash navbatda,
real-time emas). ~50 kursant uchun tavsiya:

- `.env` da: `LLM_MODEL=llama3.2:3b`, `WHISPER_MODEL=small`, `WHISPER_DEVICE=cpu` (default shunday)
- Modellarni yuklash: `LLM_MODEL=llama3.2:3b WHISPER_MODEL=small ./download_models.sh`
- GPU override'siz ishga tushiring: `docker compose up -d --build` (worker-cpu hamma navbatni oladi)
- Writing/speaking baholash bir topshiriq uchun ~15–40 soniya olishi mumkin — bu normal,
  kursant "baho tayyorlanmoqda" ko'radi. Ko'p bir vaqtda topshirilsa navbat cho'ziladi.
- Agar AI umuman kerak bo'lmasa (faqat testlar/kontent): `USE_FAKE_AI=1` qo'ying —
  Ollama/Whisper/LanguageTool'siz ishlaydi.

> Server sekin bo'lsa: `worker-cpu` `--concurrency` ni kamaytiring (masalan 2), yoki
> `WHISPER_MODEL=base` ga tushiring.

## 9. Xavfsizlik eslatmalari

- `.env` dagi `JWT_SECRET` va parollarni albatta o'zgartiring
- Media faqat autentifikatsiya bilan beriladi (Nginx X-Accel-Redirect)
- To'g'ri javoblar API orqali kursantga ketmaydi (grader faqat serverda)
- Server soati to'g'ri bo'lsin (streak/SRS uchun) — LAN'da NTP yoki qo'lda nazorat
