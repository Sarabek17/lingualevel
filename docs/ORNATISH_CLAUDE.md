# O'rnatish runbook'i — Claude Code uchun

> Bu hujjat **agent uchun** yozilgan: LinguaLevel Pro platformasini mijozning
> kompyuteriga noldan, to'liq ishlaydigan holatda (barcha o'quv kontenti va audio bilan)
> o'rnatish ketma-ketligi.
>
> **Qoida:** qadamlarni tartib bilan bajar. Har qadam oxirida **Tekshiruv** bor —
> u o'tmasa keyingi qadamga o'tma, avval «Muammolar» bo'limiga qara.
> Foydalanuvchi o'zbekcha gapiradi — javoblarni ham o'zbekcha yoz.

---

## 0. Boshlashdan oldin foydalanuvchidan so'ra

Bu 4 ta javobsiz o'rnatishni boshlama:

| # | Savol | Nega kerak | Standart |
|---|---|---|---|
| 1 | **Server IP manzili** (LAN'dagi, masalan `192.168.1.100`) | HTTPS sertifikati shu manzilga yoziladi; keyin o'zgartirish = sertifikatni qayta yasash | — |
| 2 | **AI rejimi:** to'liq AI'mi yoki AI'siz? | To'liq AI ~7 GB model yuklashni talab qiladi (internet kerak). AI'siz rejimda writing/speaking qoidalar bilan baholanadi, qolgan hamma narsa (darslar, testlar, o'yinlar, **daraja imtihoni**) 100% ishlaydi | AI'siz (`USE_FAKE_AI=1`) |
| 3 | **Admin paroli** (kuchli) | Birinchi admin hisobi shu parol bilan yaratiladi | — |
| 4 | **Serverda NVIDIA GPU bormi?** | Bor bo'lsa `docker-compose.gpu.yml` qo'shiladi, AI ~10x tez ishlaydi | Yo'q |

> Agar foydalanuvchi «bilmayman» desa: IP'ni `ipconfig` / `ip addr` bilan o'zing top va
> tasdiqlat; AI rejimida **AI'siz** dan boshla (keyin istalgan vaqtda yoqsa bo'ladi).

---

## 1. Talablarni tekshir

```bash
docker --version          # 24+ kutiladi
docker compose version    # v2 kutiladi
git --version
```

Disk joyi: **AI'siz ~15 GB**, **AI bilan ~30 GB**.

Portlar `80` va `443` bo'sh bo'lishi shart:

```bash
# Linux
ss -ltnp | grep -E ':(80|443)\b' || echo "portlar bo'sh"
# Windows (PowerShell)
Get-NetTCPConnection -LocalPort 80,443 -State Listen -ErrorAction SilentlyContinue
```

**Tekshiruv:** `docker run --rm hello-world` muvaffaqiyatli tugasin.

> **Windows'da:** Docker Desktop ishga tushgan va WSL2 backend yoqilgan bo'lsin.
> `.sh` skriptlar uchun Git Bash ishlat, yoki ularning `.ps1` juftini chaqir.

---

## 2. Repozitoriyani klonla

```bash
git clone https://github.com/Sarabek17/lingualevel.git
cd lingualevel
```

**Tekshiruv:** `ls backend/scripts/alc_content | wc -l` → **30** (30 ta ALC kitobi).

---

## 3. Audio fayllarni yuklab ol (372 MB)

Audio git'da emas — u GitHub Release'ga zip qilib biriktirilgan.

```bash
# Linux / macOS / Git Bash
infra/scripts/fetch_media.sh

# Windows PowerShell
powershell -ExecutionPolicy Bypass -File infra\scripts\fetch_media.ps1
```

**Tekshiruv:** `ls alc_media/*.mp3 | wc -l` → **163**.

> Internet yo'q bo'lsa: `alc_media.zip` ni boshqa kompyuterda yuklab, fleshka bilan
> ko'chir va `alc_media/` ichiga och. Bu qadam o'tkazib yuborilsa platforma baribir
> ishlaydi, lekin **listening darslarida audio bo'lmaydi**.

---

## 4. `.env` faylini tayyorla

```bash
cd infra
cp .env.example .env
```

Endi **3 ta qiymatni** almashtirish shart. Kuchli sirlarni generatsiya qil:

```bash
# JWT_SECRET va POSTGRES_PASSWORD uchun
python -c "import secrets; print(secrets.token_urlsafe(48))"
python -c "import secrets; print(secrets.token_urlsafe(24))"
```

`infra/.env` da o'zgartir:

| Kalit | Qiymat |
|---|---|
| `POSTGRES_PASSWORD` | generatsiya qilingan parol |
| `DATABASE_URL` | **shu parol bilan** yangila: `postgresql+asyncpg://et:<PAROL>@postgres:5432/englishteacher` |
| `JWT_SECRET` | generatsiya qilingan uzun satr |
| `CORS_ORIGINS` | `https://<SERVER_IP>` (masalan `https://192.168.1.100`) |
| `USE_FAKE_AI` | AI'siz rejim uchun `1`, to'liq AI uchun `0` |

> ⚠️ `POSTGRES_PASSWORD` va `DATABASE_URL` dagi parol **bir xil** bo'lishi shart —
> aks holda API bazaga ulanolmaydi.
>
> ⚠️ `ENVIRONMENT=production` bo'lganda `JWT_SECRET` kuchli bo'lmasa API **ataylab
> ishga tushmaydi** (fail-fast). Bu xato emas, himoya.

**Tekshiruv:** `grep -c "CHANGE_ME" .env` → **0**.

---

## 5. HTTPS sertifikatini yarat

Mikrofon (speaking mashqlari) faqat HTTPS'da ishlaydi — bu qadam majburiy.

```bash
# Linux / macOS / Git Bash — IP manzilni qo'y
infra/scripts/make_certs.sh 192.168.1.100

# Windows PowerShell
powershell -ExecutionPolicy Bypass -File infra\scripts\make_certs.ps1 192.168.1.100
```

**Tekshiruv:** `ls infra/nginx/certs/server.crt infra/nginx/certs/server.key` — ikkalasi ham bor.

> Skript IP manzilni ham, hostname'ni ham qabul qiladi. **IP tavsiya etiladi** —
> LAN'da DNS bo'lmasligi mumkin. Sertifikat 10 yilga yaraladi.

---

## 6. AI modellarini yukla — **faqat to'liq AI rejimida**

`USE_FAKE_AI=1` bo'lsa **bu qadamni butunlay o'tkazib yubor** va 7-qadamga o't.

```bash
infra/scripts/download_models.sh      # yoki .ps1 — internet kerak, ~7 GB
```

Bu `infra/models/` ichiga Ollama LLM, Piper ovozi va faster-whisper modellarini yig'adi.
Offline serverga o'rnatayotgan bo'lsang, bu papkani internetli mashinada tayyorlab,
disk bilan ko'chir.

**Tekshiruv:** `du -sh infra/models` → bir necha GB.

---

## 7. Stack'ni ko'tar

```bash
cd infra

# GPU'siz (odatiy holat):
docker compose up -d --build

# GPU bilan:
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
```

Birinchi qurish 5–15 daqiqa oladi (frontend bundle + python paketlari).

**Tekshiruv:**

```bash
docker compose ps           # postgres, redis, api, worker-cpu, nginx — hammasi "running"
curl -sk https://localhost/health    # {"status":"ok",...}
```

---

## 8. Bazani yarat va boshlang'ich ma'lumot

Ketma-ketlik **muhim** — shu tartibda bajar:

```bash
# 8.1 Jadval sxemasi (versiyalangan migratsiya — kelajakdagi yangilanishlar uchun to'g'ri yo'l)
docker compose exec api alembic upgrade head

# 8.2 Nishonlar (badge'lar)
docker compose exec api python -m scripts.seed_badges

# 8.3 Admin hisobi — parolni foydalanuvchi bergan kuchli parolga almashtir
docker compose exec api python -m scripts.create_admin admin "Administrator" "<KUCHLI_PAROL>"
```

**Tekshiruv:** `docker compose exec api alembic current` → oxirgi revizyani ko'rsatsin
(`f7b2c4d6e8a1` yoki undan keyingisi — bu daraja imtihoni migratsiyasi).

> `scripts.init_db` ni **production'da ishlatma** — u dev/demo uchun.
> `scripts.seed_demo` ni ham ishlatma — u soxta kurslar yaratadi.

---

## 9. ALC o'quv kontentini import qil

Bu eng uzun qadam (~2–5 daqiqa): **30 kitob → 5 kurs, ~149 dars**, testlar, o'yinlar,
lug'at to'plamlari va audio bilan.

```bash
docker compose exec api python -m scripts.seed_alc
```

Idempotent — qayta ishga tushirilsa mavjud kitoblarni o'tkazib yuboradi.

**Tekshiruv** — bitta buyruq bilan hammasini solishtir:

```bash
docker compose exec -T postgres psql -U et -d englishteacher -c "
select 'kurslar'    as nima, count(*) from courses        where deleted_at is null
union all select 'modullar',  count(*) from course_modules where deleted_at is null
union all select 'darslar',   count(*) from lessons        where deleted_at is null
union all select 'audio',     count(*) from media_files    where kind='audio'
union all select 'savollar',  count(*) from questions
union all select 'lugat',     count(*) from vocab_words;"
```

Toza o'rnatishda tasdiqlangan qiymatlar:

| Nima | Kutilgan |
|---|---|
| kurslar | **5** (A1, A2, B1, B2, C1 — har biriga 1 tadan) |
| modullar (kitoblar) | **30** |
| darslar | **149** |
| audio fayllar | **163** |
| savollar | **1202** |
| lug'at so'zlari | **2544** |

> Audio **0** chiqsa — 3-qadam bajarilmagan (`alc_media/` bo'sh edi). Avval audioni
> yuklab ol, so'ng modullarni o'chirib `seed_alc` ni qayta ishga tushir (import
> idempotent bo'lgani uchun mavjud kitoblarni o'tkazib yuboradi).

---

## 10. O'qituvchi hisobini yarat

Admin bilan brauzerdan kir (`https://<SERVER_IP>`) → **Foydalanuvchilar** → yangi
foydalanuvchi, roli **teacher**. Skript orqali faqat admin yaratiladi, o'qituvchi
esa interfeys orqali qo'shiladi.

**Tekshiruv:** o'qituvchi login qila olsin va **Imtihonlar** bo'limini ko'rsin.

---

## 11. Yakuniy tekshiruv (smoke test)

```bash
IP=192.168.1.100   # server manzili

# 1) Sog'liq
curl -sk https://$IP/health

# 2) Login
TOKEN=$(curl -sk -X POST https://$IP/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"<PAROL>"}' | python -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

# 3) Kurslar ro'yxati — 5 ta kurs
curl -sk https://$IP/api/v1/content/courses -H "Authorization: Bearer $TOKEN" \
  | python -c "import sys,json;d=json.load(sys.stdin);print(len(d),'kurs:',[c['level'] for c in d])"

# 4) Daraja imtihoni moduli javob beryaptimi
curl -sk https://$IP/api/v1/exams/admin/levels -H "Authorization: Bearer $TOKEN" \
  | python -c "import sys,json;print([r['level'] for r in json.load(sys.stdin)])"
```

Brauzerda qo'lda:

- [ ] `https://<SERVER_IP>` ochiladi (sertifikat ogohlantirishini qabul qil)
- [ ] Admin kiradi, 5 ta kurs ko'rinadi
- [ ] Bitta darsni ochib, audio ijro etiladi
- [ ] Kursant hisobi bilan bitta mashqni yechib bo'ladi
- [ ] **Imtihonlar** bo'limi ochiladi va darajalar ro'yxati ko'rinadi

Offline holatini tekshir (tashqi CDN havolasi bo'lmasin):

```bash
docker compose exec api python -m scripts.check_offline /app
```

---

## 12. Daraja imtihonini sozlash (yangi funksiya)

**Muhim:** o'rnatishdan keyin imtihon banklari **bo'sh** bo'ladi — ya'ni hech qanday
daraja qulflanmagan va platforma avvalgidek ishlayveradi. Qulflash o'qituvchi savol
yuklagandan keyin **avtomatik** yoqiladi.

O'qituvchiga tushuntir:

1. **Imtihonlar** bo'limiga kir → daraja tanla (masalan A1) → **Imtihon yaratish**
2. Sozlamalar: `Savol soni = 100`, `O'tish chegarasi = 60%` (ya'ni 100 tadan 60 tasi)
3. **Savollar banki** → kamida **100 ta** savol yukla (ko'proq bo'lsa yaxshi —
   har kursantga tasodifiy 100 tasi tushadi)
   - Bittalab qo'shish, yoki **Ommaviy import** (Aiken / JSON formati)
   - Savolga **audio yuklash** mumkin (listening testlari uchun)
   - Faqat avtomatik baholanadigan turlar qabul qilinadi (mcq, true/false, matching…)
4. Bank 100 taga yetgach — **A2 darajasi avtomatik qulflanadi**: kursant A1 darslarini
   tugatib, imtihondan 60+ ball olmaguncha A2 ga o'tolmaydi
5. **Natijalar** yorlig'ida o'qituvchi har bir kursantning ballini, urinishlarini va
   qaysi savolda xato qilganini ko'radi

> Bank 100 taga yetmasa daraja **qulflanmaydi** — bu ataylab shunday, o'qituvchi
> bankni tinch tayyorlashi uchun.

---

## 13. Kursant kompyuterlarini tayyorla

Har bir kursant kompyuterida:

1. `infra/nginx/certs/server.crt` ni ko'chir
2. **Windows:** ikki marta bos → «Install Certificate» → «Local Machine» →
   «Trusted Root Certification Authorities»
3. Brauzerni qayta ishga tushir va `https://<SERVER_IP>` ni och

Sertifikat o'rnatilmasa brauzer ogohlantiradi va **mikrofon bloklanishi mumkin**.

---

## 14. Muammolar va yechimlari

| Alomat | Sabab | Yechim |
|---|---|---|
| `api` konteyneri qayta-qayta o'chadi | `JWT_SECRET` kuchsiz yoki `CHANGE_ME` | `.env` da kuchli sir qo'y, `docker compose up -d api` |
| API bazaga ulanolmaydi | `POSTGRES_PASSWORD` va `DATABASE_URL` dagi parollar farq qiladi | ikkalasini tenglashtir, `docker compose down && docker compose up -d` |
| Parolni o'zgartirdim, baribir eski parol | `pgdata` volume'da eski parol qolgan | `docker compose down -v` (⚠️ **bazani o'chiradi**) so'ng 7–9 qadamlarni qayta bajar |
| `seed_alc` «audio topilmadi» deydi | `alc_media/` bo'sh | 3-qadamni bajar, so'ng `seed_alc` ni qayta ishga tushir |
| Sahifa ochilmaydi, `502` | `api` hali ko'tarilmagan | `docker compose logs -f api` — xatoni o'qi |
| Mikrofon ishlamaydi | HTTP orqali kirilgan yoki sertifikat ishonchsiz | `https://` ishlat, sertifikatni 13-qadamdagidek o'rnat |
| Writing/speaking baholari sekin | CPU'da AI sekin (15–40 s) | normal holat; yoki `.env` da `USE_FAKE_AI=1` |
| `alembic upgrade head` xato beradi | Baza bo'sh emas / qo'lda o'zgartirilgan | `docker compose exec api alembic current` bilan holatni ko'r |
| Portlar band | 80/443 da boshqa server (IIS, Apache) turibdi | uni to'xtat yoki `docker-compose.yml` da portni o'zgartir |

Loglar:

```bash
docker compose logs -f api          # backend
docker compose logs -f worker-cpu   # AI navbati
docker compose logs -f nginx        # HTTPS / marshrutlash
```

---

## 15. Qilma

- ❌ `infra/bootstrap.sh` — u **dev/demo** uchun: `seed_demo` chaqiradi va parolni
  `admin123` qilib qo'yadi. Mijoz o'rnatishida yuqoridagi 7–9 qadamlarni bajar
- ❌ `scripts.seed_demo` — soxta demo kurslar yaratadi, mijoz bazasini iflos qiladi
- ❌ `scripts.init_db` production'da — `alembic upgrade head` ishlat
- ❌ `.env` faylini git'ga qo'shma (u `.gitignore` da)
- ❌ Standart parollarni qoldirma (`admin123` va h.k.)
- ❌ `docker compose down -v` ni **o'ylamasdan** ishlatma — bu bazani va media'ni o'chiradi
- ❌ Sertifikat kalitini (`server.key`) hech kimga berma

---

## 16. Topshirishdan oldingi yakuniy ro'yxat

- [ ] `docker compose ps` — hamma servis `running`
- [ ] 5 ta kurs, ~149 dars bazada
- [ ] Audio ishlaydi (`media_files` da audio yozuvlar bor)
- [ ] Admin va o'qituvchi hisoblari kuchli parol bilan
- [ ] Standart/demo hisoblar (`kursant`, `e2estudent`) o'chirilgan yoki paroli almashtirilgan
- [ ] Sertifikat kursant kompyuterlariga o'rnatilgan
- [ ] Zaxira (backup) sozlangan: `infra/scripts/backup.sh /mnt/backup_disk` cron bilan
- [ ] O'qituvchiga daraja imtihoni banki qanday to'ldirilishi ko'rsatilgan (12-qadam)
- [ ] Foydalanuvchi qo'llanmasi topshirilgan: `LinguaLevel_Foydalanuvchi_Qollanmasi.docx`

---

---

## 17. Bu runbook sinalganmi?

Ha. Ushbu hujjat aynan shu repozitoriyaning **toza klonidan** boshdan-oxir bajarilib
tekshirilgan (2026-08-14): klon → audio relizdan → sertifikat → `docker compose up
--build` → **bo'sh bazada** `alembic upgrade head` (5 ta migratsiya) → `seed_badges` →
`create_admin` → `seed_alc`.

Natija yuqoridagi jadval bilan aynan bir xil chiqdi; daraja imtihonining qulflash va
ochish oqimi ham ishladi (A1 banki 100 taga yetgach A2 qulflandi, imtihon o'chirilgach
qaytadan ochildi); nginx audio faylni to'g'ri uzatdi; frontend bundle'ida bitta ham
tashqi havola topilmadi.

Sinov paytida `make_certs.sh` da ikkita xato topildi va tuzatildi — ular bo'lmasa
o'rnatish 5-qadamda uzilardi. Tuzatishlar shu repozitoriyada.

## Qo'shimcha hujjatlar

| Hujjat | Nima uchun |
|---|---|
| [DEPLOY.md](./DEPLOY.md) | Server talablari, GPU rejimi, backup/restore, offline tekshiruv |
| [../ARXITEKTURA.md](../ARXITEKTURA.md) | Tizim arxitekturasi, modullar, ma'lumot oqimi |
| [../TOPSHIRISH.md](../TOPSHIRISH.md) | Topshirish hujjati: nima ishlaydi, nima cheklangan |
| [../DARAJA_IMTIHONI_REJA.md](../DARAJA_IMTIHONI_REJA.md) | Daraja imtihoni funksiyasining to'liq spetsifikatsiyasi |
