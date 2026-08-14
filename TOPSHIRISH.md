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

> ⚠️ **Quyidagilar — namoyish uchun boshlang'ich parollar.** Repozitoriya ochiq,
> shuning uchun tizim ishga tushirilishi bilanoq **hammasini almashtiring**
> (Admin panel → Foydalanuvchilar → parolni tiklash). Yangi o'rnatishda admin paroli
> `scripts.create_admin` da o'zingiz beradigan parol bo'ladi.

| Rol | Login | Boshlang'ich parol | Imkoniyatlari |
|---|---|---|---|
| Administrator | `admin` | `admin123` | Hammasi: kontent, foydalanuvchilar, analitika, sozlamalar |
| O'qituvchi | `teacher` | `teacher123` | Dars/test yaratish, javoblarni tekshirish, analitika |
| Kursant (namuna) | `kursant` | `kursant123` | O'qish: darslar, o'yinlar, testlar, lug'at |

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

## 2a. Daraja imtihoni (100 ta test, 60 tasi to'g'ri → keyingi bosqich)

Har CEFR darajasi (A1 → A2 → B1 → B2 → C1 → C2) oxirida **yakuniy imtihon** bor.
Kursant darajaning barcha darslarini tugatgach imtihon ochiladi: bankdan
**100 ta savol tasodifiy** tushadi, kamida **60 tasiga** to'g'ri javob bersa
**keyingi daraja ochiladi**. O'tmasa — keyingi darajaning kurslari qulfda qoladi
va imtihonni qayta topshiradi (har safar boshqa savollar tushadi).

### O'qituvchi imtihonni qanday tayyorlaydi

Admin panel → **🎓 Daraja imtihonlari**:

1. Kerakli daraja kartasida **«+ Imtihon yaratish»** (standart: 100 savol, 60%).
2. **Savollar banki** bo'limida savol qo'shing — ikki yo'l bor:
   - **⬆ Ommaviy yuklash** — bir vaqtda yuzlab savolni matn sifatida qo'yasiz
     (quyidagi format) yoki `.txt`/`.json` faylni tanlaysiz. Yuklashdan oldin
     "N ta savol topildi" ko'rinishi chiqadi.
   - **+ Savol qo'shish** — bitta savolni qo'lda quriladi; shu yerda savolga
     **audio yuklash** mumkin (listening savollari uchun — kursant pleyerni
     ko'radi, tinglab javob beradi).
3. Bank to'lguncha ("84 / 100") imtihon ishga tushmaydi va keyingi darajani
   **bloklamaydi** — ya'ni tayyorlash jarayonida kursantlar to'xtab qolmaydi.
   Bankda 100 tadan ko'p savol bo'lishi tavsiya etiladi (har kursantga boshqacha
   variant tushadi, ko'chirishning oldi olinadi).

**Ommaviy yuklash formati (Aiken):** savol matni, keyin variantlar, oxirida javob.
Savollar bo'sh qator bilan ajratiladi.

```
She ___ to school every day.
A. go
B. goes
C. going
ANSWER: B

London is the capital of the UK.
ANSWER: TRUE

Choose the correct sentences.
A. I am a student
B. I are a student
C. He is a teacher
ANSWER: A, C
```

`ANSWER: TRUE` / `ANSWER: FALSE` — to'g'ri/noto'g'ri savoli (variantsiz).
`ANSWER: A, C` — bir nechta to'g'ri javobli savol.

### Sozlamalar (ixtiyoriy)

**Sozlamalar** bo'limida o'zgartirsa bo'ladi: nechta savol tushishi, o'tish bali (%),
vaqt chegarasi (daqiqa), urinishlar soni. Ekranda darhol "kursant N tadan M tasiga
to'g'ri javob berishi kerak" deb ko'rsatiladi. Shu yerda imtihonni butunlay
**o'chirish** ham mumkin (keyin daraja bloklanmay qoladi).

### Natijalarni kuzatish

**Kursant natijalari** bo'limida: kim topshirgan, nechta urinish, eng yaxshi natija
(nechta to'g'ri va necha foiz), o'tdi/o'tmadi, oxirgi topshirish sanasi. Har
urinishning **«Tafsilot»** tugmasi — har savol, kursant javobi va to'g'ri javob
(faqat xato javoblarni ko'rish filtri bilan). Shu orqali qaysi mavzu oqsayotganini
ko'rasiz.

---

## 3. Qanday ishlaydi

**Kursant:** login → O'quv yo'li → dars (matn + audio + o'yin) → test →
XP, yulduz, kunlik seriya (streak). Test o'tilsa keyingi dars ochiladi.
Darajaning barcha darslari tugagach **daraja imtihoni** ochiladi (100 savol,
60 tasi to'g'ri bo'lsa keyingi daraja ochiladi — 2a bo'limga qarang).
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
Kursantlar ro'yxatini Excel'ga chiqarish: Analitika → "Excel yuklab olish".

### Daraja imtihoniga savollar tayyorlash
Admin panel → **Daraja imtihonlari** → daraja → **Savollar banki** →
«⬆ Ommaviy yuklash» (Aiken formati, 2a bo'limga qarang). Audio kerak bo'lsa
«+ Savol qo'shish» formasidan foydalaning.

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
| Writing bahosi qoidalar bilan hisoblanadi | Til modeli (Ollama) hali yuklanmagan | Grammatika tekshiruvi **haqiqiy** (LanguageTool, oflayn). Ball hajm, izchillik, xato zichligi va so'z boyligi bo'yicha `app/modules/ai/scoring.py` da hisoblanadi |
| Speaking'da nutq matnga o'girilmaydi | Whisper modeli yuklanmagan | `download_models.sh` + `.env` da `USE_FAKE_AI=0` |
