# LinguaLevel — topshiruv hujjati

**Loyiha:** Harbiy kursantlar uchun oflayn (LAN) ingliz tili o'qitish platformasi
**Buyurtmachi talabi:** ALC (American Language Course) 30 ta darsligi asosida —
kitob materiallarini interaktiv qilish, listening / reading / writing / speaking
ko'nikmalarini shakllantirish, grammar va vocabulary o'rgatish, daraja bo'yicha
test olish.

---

## 1. Kirish

Manzil: **https://<server-ip>/** (LAN ichida).
Sertifikat o'z-imzoli — brauzer ogohlantirsa "Qo'shimcha → Baribir o'tish" bosiladi.

| Rol | Login | Parol | Imkoniyatlari |
|---|---|---|---|
| Administrator | `admin` | `admin123` | Hammasi: kontent, foydalanuvchilar, analitika, sozlamalar |
| O'qituvchi | `teacher` | `teacher123` | Dars/test yaratish, javoblarni tekshirish, analitika |
| Kursant (namuna) | `kursant` | `kursant123` | O'qish: darslar, o'yinlar, testlar, lug'at |

> **Muhim:** topshirishdan keyin bu parollarni almashtiring
> (Admin panel → Foydalanuvchilar → parolni tiklash).

---

## 2. Yuklangan o'quv kontenti

Klient bergan 30 ta ALC darsligi to'liq platformaga o'tkazildi.

| Kurs (daraja) | Kitoblar | Modul | Dars |
|---|---|---|---|
| ALC A1 — Boshlang'ich | Books 1–6 | 6 | 30 |
| ALC A2 — Elementary | Books 7–12 | 6 | 30 |
| ALC B1 — Intermediate | Books 13–18 | 6 | 29 |
| ALC B2 — Upper-Intermediate | Books 19–24 | 6 | 30 |
| ALC C1 — Advanced | Books 25–30 | 6 | 30 |

Daraja taqsimoti klient bergan jadval bo'yicha (1-6 → A1, 7-12 → A2, 13-18 → B1,
19-24 → B2, 25-30 → C1).

### Har darsda nima bor

- **Matn bo'limlari** — kitobdan qayta terilgan: kirish, lug'at, dialoglar,
  grammatika qoidalari, o'qish matnlari. Skanerdagi OCR xatolari tozalangan,
  har bo'limga o'zbekcha izoh qo'shilgan.
- **Audio** — klient bergan mp3 fayllar tegishli darsga transkript bilan
  biriktirilgan (Books 1–5, 163 ta fayl). Pleyerda tezlikni sozlash (0.75×–1.5×)
  va transkriptni ko'rsatish imkoni bor.
- **O'yinlar** — har darsda 2–4 ta, 7 turdan: Word Match, Flip Memory,
  Word Scramble, Sentence Builder, Quiz Rush, Hangman, Krossvord.
- **Test** — har dars oxirida 8–10 savol, 5 turdan aralash: variantli,
  to'g'ri/noto'g'ri, bo'shliq to'ldirish, moslashtirish, tartiblash.
- **Writing / Speaking topshiriqlari** — kursant yozadi yoki mikrofonga gapiradi,
  AI dastlabki baho beradi, o'qituvchi yakuniy bahoni qo'yadi.
- **Lug'at to'plami** — har kitob uchun alohida, tarjima + transkripsiya + misol
  bilan; takrorlash rejimi (interval takrorlash algoritmi) bor.
- **Checkpoint** — har kitobning 5-darsi nazorat darsi (o'tish chegarasi 70%).
  O'tmaguncha keyingi modul ochilmaydi.

---

## 3. Qanday ishlaydi

**Kursant:** login → O'quv yo'li → dars (matn + audio + o'yin) → test →
XP, yulduz, kunlik seriya (streak). Test o'tilsa keyingi dars ochiladi.
Dars qilmasa avtomatik eslatma keladi (har kuni 10:00), seriya yo'qolish
xavfi bo'lsa ogohlantirish (19:00).

**O'qituvchi:** Admin panel → Kontent → **🪄 Ustaxona** tugmasi bilan 3 qadamda
yangi dars: (1) nom va ko'nikma turi, (2) manba matn / audio / o'yin uchun so'z
juftlari, (3) avtomatik test va e'lon. O'yin uchun faqat `so'z = tarjima`
qatorlarini yozish kifoya — qolganini tizim o'zi quradi.

---

## 4. Amaliy vazifalar

### Yangi audio qo'shish (qolgan kitoblar uchun)
1. Admin bilan kiring → Kontent → kerakli kitob moduli → dars
2. "Bo'lim qo'shish" → tur: **Audio** → mp3 faylni tanlang
3. Transkriptni (ixtiyoriy) kiriting → Saqlash

### Kursant qo'shish
Admin panel → Foydalanuvchilar → "Yangi foydalanuvchi" → rol: kursant.
Ko'p kursantni birdan qo'shish uchun Excel import mavjud.

### Zaxira nusxa
```bash
docker exec englishteacher-postgres-1 pg_dump -U et et > backup_$(date +%F).sql
docker run --rm -v englishteacher_media:/m -v $(pwd):/b alpine tar czf /b/media.tar.gz /m
```

### Kontentni qayta import qilish
```bash
docker exec englishteacher-api-1 python -m scripts.seed_alc            # yangi kitoblar
docker exec englishteacher-api-1 python -m scripts.seed_alc --books 5 --replace
```
Audio manbasi: repozitoriy ildizidagi `alc_media/` papkasi (compose orqali
konteynerga ulangan). Fayllar git'ga kirmaydi — klient fleshkasidan ko'chiriladi.

---

## 5. Ishga tushirish

```bash
cd infra
docker compose up -d          # ma'lumotlar docker volume'da saqlanadi
```

Birinchi o'rnatishda: `docker compose exec api alembic upgrade head`, so'ng
`python -m scripts.create_admin <login> <ism> <parol>` va
`python -m scripts.seed_alc`.

To'liq yo'riqnoma: `docs/DEPLOY.md`.

---

## 6. Ma'lum cheklovlar (halol qayd)

| Nima | Sabab | Yechim |
|---|---|---|
| Book 17, Lesson 2 yo'q | Klient yuborgan materiallarda bu darsning PDF'i kelmagan | PDF kelsa Ustaxona orqali 15 daqiqada qo'shiladi |
| Audio faqat Books 1–5 da | Telegram orqali shu qismi yuborilgan; qolgani 5 GB fleshkada | 4-bo'limdagi yo'riqnoma bilan qo'shiladi |
| Kitob rasmlari kiritilmagan | Skanerlar oq-qora va past sifatli edi | Kontent rangli zamonaviy UI bilan qayta terilgan |
| Ba'zi rasm-mashqlar matnga aylantirilgan | Diagramma/rasm talab qiladigan mashqlar (masalan qurol qismlarini rasmda belgilash) | Matnli yoki speaking topshirig'i sifatida berilgan |
| AI baholash "soxta" rejimda | `USE_FAKE_AI=1` — real modellar yuklab olinmagan | `.env` da o'chiring + `download_models.sh` ishga tushiring |
