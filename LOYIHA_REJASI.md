# Kursantlar uchun Ingliz tili o'rgatish platformasi — Loyiha rejasi

**Sana:** 2026-07-22
**Muhit:** Lokal tarmoq (LAN), internetsiz, brauzerda ishlaydi, lokal AI bilan.
**Texnik arxitektura:** [ARXITEKTURA.md](./ARXITEKTURA.md)

---

## 1. Loyiha maqsadi

Harbiy kursantlarga ingliz tilini o'rgatish uchun to'liq offline platforma:

- 4 ta ko'nikma: **Listening, Reading, Writing, Speaking**
- Qo'shimcha: **Grammar** va **Vocabulary**
- Har bir bo'lim asosida **testlar**
- **Duolingo uslubidagi progressiya:** guruhlar yo'q — topshiriqni bajargan kursantga keyingi dars ochiladi, har kim o'z tezligida yuradi
- Kursantlarning **o'zlashtirishini kuzatish va analitika**
- Darslar (audio, matn, video, PDF) **admin tomonidan yuklanadi**
- Hammasi **bitta serverda**, kursantlar brauzer orqali LAN ichida kiradi
- **Lokal AI** — writing/speaking'ni avtomatik baholash, feedback berish

## 2. Asosiy cheklovlar (bularni doim yodda tutish kerak)

| Cheklov | Nimani anglatadi |
|---|---|
| Internet yo'q | Hech qanday CDN, Google Fonts, tashqi API ishlatilmaydi. Hamma kutubxona, shrift, model fayllari loyiha ichida bo'ladi |
| LAN | Bitta server mashina, qolganlar brauzer orqali `http://server-ip` ga kiradi |
| Brauzer | Kursant kompyuterlariga hech narsa o'rnatilmaydi (faqat brauzer). Mikrofon uchun HTTPS yoki brauzer sozlamasi kerak bo'ladi (pastda 11-bo'limga qarang) |
| Lokal AI | GPU bo'lsa yaxshi ishlaydi; AI vazifalari navbat (queue) orqali bajariladi, real-time emas |

## 3. Foydalanuvchi rollari

1. **Admin** — tizimni boshqaradi: foydalanuvchilar, kurslar/darslar (o'quv yo'li), testlar, umumiy analitika.
2. **O'qituvchi** (ixtiyoriy, keyinroq qo'shsa ham bo'ladi) — kursantlar natijalarini ko'radi, writing/speaking'ni qo'lda baholaydi (AI bahosini tasdiqlaydi/to'g'irlaydi).
3. **Kursant** — o'quv yo'li bo'ylab individual harakat qiladi: darsni tugatsa keyingisi ochiladi (Duolingo uslubi).

> **Guruhlar YO'Q** — har kursant umumiy o'quv yo'li bo'ylab o'z tezligida, yakka tartibda o'qiydi.

> MVP'da Admin va Kursant yetarli. O'qituvchi rolini 2-bosqichda qo'shamiz.

## 4. Modullar va funksional talablar

### 4.1. Autentifikatsiya va foydalanuvchilar
- Login/parol bilan kirish (JWT yoki session)
- Admin foydalanuvchi yaratadi (kursantlar o'zi ro'yxatdan o'tmaydi — yopiq tizim)
- Kursant darajasi (Beginner / Elementary / Pre-Intermediate / Intermediate yoki CEFR: A1–B2)
- Parolni admin tiklaydi

### 4.2. Kontent boshqaruvi (Admin panel)
- **Kurslar → Modullar → Darslar** ierarxiyasi (masalan: "Beginner kursi → Unit 3 → Dars: At the airport")
- Dars ichida bo'limlar (section): matn (rich text), rasm, audio, video, PDF
- Fayl yuklash: MP3/WAV (audio), MP4 (video), PDF, PNG/JPG — hajm limiti va format tekshiruvi bilan
- Audio uchun: transkript (matn) biriktirish imkoniyati — listening mashqlarida kerak
- Darslar tartibini belgilash (drag-drop) — bu tartib kursant ko'radigan o'quv yo'lini (path) hosil qiladi
- Dars status: qoralama / e'lon qilingan

### 4.3. O'quv yo'li — Duolingo uslubidagi progressiya (tizimning yuragi)

Kursant kursni vizual **yo'l/xarita** ko'rinishida ko'radi: modullar bosqichma-bosqich, ichida darslar doiracha ko'rinishida (Duolingo'dagi kabi).

**Ochilish qoidalari:**
- Boshida faqat 1-dars ochiq, qolganlari qulflangan (qulf belgisi bilan ko'rinadi)
- Dars "tugatilgan" hisoblanadi: kontent ko'rib chiqilib, dars mashqlari o'tish balidan (masalan, 80% — admin sozlaydi) yuqori bajarilsa
- Tugatilgan zahoti keyingi dars avtomatik ochiladi (animatsiya bilan)
- Modul oxirida **checkpoint-test** — modul bo'yicha aralash test; o'tmasa keyingi modul ochilmaydi
- Har dars uchun natijaga qarab 1–3 **yulduz**; tugatilgan darsni qayta ishlash mumkin (yaxshiroq natija uchun)
- **Darajalash (placement) testi:** yangi kursant testdan o'tsa, yo'lning mos joyigacha darslar avtomatik ochiladi (hammani noldan boshlatmaslik uchun)
- Admin istisno qila oladi: muayyan kursantga qo'lda dars ochib berish

**Motivatsiya elementlari (Duolingo'dan olingan):**
- **XP** (tajriba ballari) — har mashq/dars uchun
- **Streak** — ketma-ket faol kunlar soni
- **Kunlik maqsad** (masalan, kuniga 50 XP)
- **Leaderboard** — kursantlar o'rtasida XP bo'yicha reyting (ixtiyoriy, o'chirib qo'yiladigan)
- **Yutuqlar/nishonlar (badges)** — "100 so'z o'rgandi", "7 kunlik streak" va h.k.

### 4.4. Test dvigateli (hamma modul uchun umumiy)
Savol turlari:
- Bitta to'g'ri javobli (MCQ)
- Bir nechta to'g'ri javobli
- To'g'ri/Noto'g'ri (True/False/Not Given)
- Bo'sh joyni to'ldirish (gap-fill) — variantlar bilan yoki erkin yozish
- Moslashtirish (matching)
- Tartiblash (so'zlarni/gaplarni tartibga solish)
- Ochiq javob / insho (Writing — AI + qo'lda baholanadi)
- Og'zaki javob (Speaking — mikrofon orqali yoziladi, AI + qo'lda baholanadi)

Test sozlamalari:
- Vaqt limiti, urinishlar soni, savollarni aralashtirish, o'tish bali
- Savollar bankidan tasodifiy tanlash (har kursantga har xil variant — ko'chirmachilikka qarshi)
- Natijani darhol ko'rsatish yoki o'qituvchi tekshirgandan keyin ko'rsatish
- Testlar turi: dars ichidagi mashq / modul oxiridagi checkpoint-test / **darajalash testi (placement)** / yakuniy imtihon

### 4.5. Listening moduli
- Admin audio + savollar yuklaydi
- Kursant: audioni tinglaydi (necha marta tinglash mumkinligini admin belgilaydi), savollarga javob beradi
- Audio pleer: pauza, orqaga qaytarish, tezlikni sekinlashtirish (0.75x) — sozlanadigan
- Transkriptni javobdan keyin ko'rsatish (o'rganish rejimida)
- **AI bilan:** Piper TTS orqali istalgan matndan audio yaratish (diktor yozib bermasa ham bo'ladi)

### 4.6. Reading moduli
- Matn + savollar (IELTS/xalqaro formatga o'xshash: T/F/NG, MCQ, gap-fill)
- Lug'at integratsiyasi: matndagi so'zni ikki marta bosganda tarjima/izoh chiqadi va "mening lug'atimga qo'shish" tugmasi
- O'qish tezligi statistikasi (ixtiyoriy)

### 4.7. Writing moduli
- Topshiriq turi: gap yozish, xat yozish, insho (so'z limiti bilan)
- Kursant brauzerda yozadi, so'z hisoblagich bilan
- **AI baholash (lokal):**
  - LanguageTool — grammatik/imlo xatolarni belgilab beradi (so'zma-so'z, qizil chiziq bilan)
  - Lokal LLM (Ollama) — umumiy feedback: tuzilish, mazmun, taxminiy ball (rubrika bo'yicha: Task Achievement, Coherence, Grammar, Vocabulary)
- O'qituvchi/admin AI bahosini ko'rib, tasdiqlaydi yoki o'zgartiradi (yakuniy baho — inson nazorati bilan)

### 4.8. Speaking moduli
- Topshiriq turlari:
  - **O'qib berish (read aloud):** berilgan matnni ovoz chiqarib o'qish
  - **Savolga javob:** savol ko'rsatiladi/eshittiriladi, kursant 30–60 soniya gapiradi
  - **Rasm tasvirlash**
- Brauzer mikrofondan yozib oladi (MediaRecorder API), serverga yuboradi
- **AI baholash (lokal, navbat orqali):**
  - faster-whisper — nima deganini matnga o'giradi (transkripsiya)
  - Read-aloud'da: asl matn bilan transkriptni solishtirish → to'g'ri o'qilgan so'zlar %, xato so'zlar ro'yxati
  - Ravonlik metrikalari: so'z/daqiqa tezligi, pauzalar
  - LLM — javob mazmuni bo'yicha feedback (savolga javob berdimi, grammatikasi)
- 2-bosqichda (ixtiyoriy, murakkab): fonema darajasida talaffuz bahosi (GOP usuli — Kaldi/GOPT). MVP'ga kiritmaymiz.

### 4.9. Grammar moduli
- Grammatik mavzular kutubxonasi (admin yuklaydi: qoida + misollar + mashqlar)
- Mavzu bo'yicha mashqlar (test dvigatelidan foydalanadi)
- Xato qilingan mavzular bo'yicha takroriy mashq tavsiyasi (analitikaga bog'lanadi)

### 4.10. Vocabulary moduli
- So'z to'plamlari (admin yuklaydi: so'z, transkripsiya, tarjima, misol gap, rasm, audio)
- **Audio avtomatik:** Piper TTS har bir so'zning talaffuzini generatsiya qiladi — admin ovoz yozishi shart emas
- **Spaced Repetition (SRS):** flashcard rejimi, SM-2 yoki Leitner algoritmi — so'z qanchalik yaxshi bilinsa, shunchalik kech takrorga chiqadi
- Mashq turlari: so'z↔tarjima, audio→so'z, gap ichida to'ldirish
- Kursantning shaxsiy lug'ati (reading'dan qo'shilgan so'zlar ham shu yerda)
- Harbiy/aviatsiya terminologiyasi uchun alohida to'plamlar qilish mumkin

### 4.11. Analitika va progress
**Kursant ko'radigan:**
- Umumiy progress (kurs necha % tugatilgan)
- Har ko'nikma bo'yicha o'rtacha ball (Listening/Reading/Writing/Speaking/Grammar/Vocabulary) — radar diagramma
- Test natijalari tarixi, dinamika grafigi
- SRS statistikasi (nechta so'z o'rganilgan/takrorda)
- XP, streak, kunlik maqsad bajarilishi, faollik kalendari, leaderboard'dagi o'rni

**Admin/o'qituvchi ko'radigan:**
- Barcha kursantlar jadvali: har biri o'quv yo'lining qayerida (qaysi darsda), o'rtacha ball, XP, oxirgi faollik
- Qaysi savollar eng ko'p xato qilinyapti (savol sifatini ham ko'rsatadi)
- Qaysi grammatik mavzular umumiy zaif
- Kursant bo'yicha batafsil: barcha urinishlar, writing/speaking javoblari (audio eshitish mumkin)
- Davr bo'yicha hisobot (oy/semestr), Excel (xlsx) eksport
- "Tiqilib qolgan" kursantlar ro'yxati (bitta darsda ko'p urinish qilgan yoki uzoq turib qolganlar — o'qituvchi yordamga keladi)

## 5. Lokal AI — research natijalari va tanlovlar

Hammasi ochiq kodli, bepul, to'liq offline ishlaydi. Bir marta internet bor joyda yuklab olib, serverga ko'chiriladi.

| Vazifa | Vosita | Izoh |
|---|---|---|
| Matn generatsiya, feedback, baholash | **Ollama + Llama 3.3 8B** (yoki Qwen 3 8B) | 2026 holatiga sub-10B sinfda eng yaxshi ko'rsatma-bajarish (IFEval ~92%). Q4 kvantlashda ~6GB VRAM yetadi. Writing feedback, speaking feedback, savol generatsiyasi |
| Nutqni matnga o'girish (STT) | **faster-whisper** (small/medium model) | Whisper'ning tezlashtirilgan versiyasi, MIT litsenziya. Speaking javoblarini transkripsiya qiladi. GPU'da bir necha soniyada, CPU'da ham ishlaydi (sekinroq) |
| Matndan ovoz (TTS) | **Piper** | CPU'da ham real-timedan 10x tez, ~75MB model, tabiiy inglizcha ovozlar (Lessac tavsiya etiladi). Vocabulary talaffuzi va listening material yaratish uchun |
| Grammatika tekshirish | **LanguageTool** (self-hosted server) | Docker/Java server, HTTP API. Writing'dagi xatolarni aniq joyi bilan qaytaradi — Grammarly'ning offline muqobili |
| Talaffuz bahosi (fonema darajasida) | GOP usuli (Kaldi `gop_speechocean762` retsepti yoki GOPT) | **2-bosqich uchun.** Murakkab, sozlash qiyin. MVP'da Whisper-transkript solishtirish yetarli |

### AI qayerda ishlatiladi (aniq ro'yxat)
1. **Writing:** LanguageTool xatolarni belgilaydi + LLM rubrika bo'yicha ball va izoh yozadi → o'qituvchi tasdiqlaydi
2. **Speaking:** faster-whisper transkripsiya → so'z aniqligi % (read-aloud), tezlik/pauza metrikalari → LLM mazmun bo'yicha feedback
3. **Vocabulary/Listening:** Piper TTS audio generatsiya
4. **Savol generatsiyasi (admin uchun yordamchi):** admin matn/mavzu beradi → LLM savollar taklif qiladi → admin tahrirlaydi va tasdiqlaydi (avtomatik chiqmaydi!)
5. **AI-tutor chat (ixtiyoriy, oxirgi bosqich):** kursant grammatika bo'yicha savol beradi, lokal LLM javob beradi

### Muhim arxitektura qoidasi: AI = navbat (job queue)
30 kursant bir vaqtda speaking topshirsa, GPU hammaga bir vaqtda javob berolmaydi. Shuning uchun:
- AI vazifalari (transkripsiya, baholash) **navbatga** qo'yiladi va ketma-ket/2-3 parallel bajariladi
- Kursant "Javobingiz qabul qilindi, baho bir necha daqiqada tayyor bo'ladi" ko'radi
- Oddiy testlar (MCQ va h.k.) AI'siz, bir zumda tekshiriladi — asosiy oqim AI'ga bog'liq emas

## 6. Texnologiya stack (tavsiya)

| Qatlam | Tanlov | Sabab |
|---|---|---|
| Frontend | **React + TypeScript + Vite** | Katta ekotizim, offline bundle qilish oson. UI kutubxona: Ant Design yoki MUI (lokal o'rnatiladi, CDN'siz) |
| Backend | **Python + FastAPI** | AI kutubxonalar (faster-whisper, Piper) Python-native — bitta tilda hammasi. Tez, async, avtomatik API docs |
| Ma'lumotlar bazasi | **PostgreSQL** | Ishonchli, analitik so'rovlar uchun kuchli. (Juda kichik bo'lsa SQLite ham yetadi, lekin PostgreSQL'dan boshlagan ma'qul) |
| AI navbati | **Celery + Redis** (yoki oddiyroq: FastAPI BackgroundTasks + DB navbat jadvali) | Speaking/Writing baholashni fonda bajarish |
| LLM server | **Ollama** (HTTP API, `OLLAMA_NUM_PARALLEL` sozlanadi) | Modellarni boshqarish oson |
| Fayl saqlash | Server diskida papka strukturasi (`/media/lessons/...`) | MinIO shart emas, ortiqcha murakkablik |
| Web server | **Nginx** — statik fayllar, audio/video streaming (range requests), reverse proxy | |
| Deploy | **Docker Compose** (hamma servis bitta faylda) yoki Windows'da to'g'ridan-to'g'ri servislar | Docker afzal — ko'chirish oson |

> Agar jamoangiz .NET yoki Node.js'da kuchli bo'lsa, backend'ni almashtirish mumkin — AI servislarni (whisper, piper) alohida kichik Python mikroservis qilib qo'yamiz, asosiy backend ularga HTTP orqali murojaat qiladi. Buni boshlashdan oldin kelishib olamiz.

## 7. Server hardware talablari

| Konfiguratsiya | Nima uchun yetadi |
|---|---|
| **Minimal (AI'siz yoki juda sekin AI):** 4 yadro CPU, 16GB RAM, SSD | Platforma o'zi + testlar. AI faqat kichik modellar bilan, sekin |
| **Tavsiya etiladigan:** 8 yadro CPU, 32GB RAM, **NVIDIA GPU 12GB VRAM** (RTX 3060 12GB / 4060 Ti 16GB), 1TB SSD | Llama 3.3 8B (Q4) + faster-whisper GPU'da parallel ishlaydi, navbat tez suriladi |
| **Yaxshi:** RTX 3090/4090 24GB | Kattaroq model (14B) yoki ko'proq parallel so'rov |

- Piper TTS va LanguageTool — CPU'da bemalol ishlaydi, GPU kerak emas
- 50–100 kursant oddiy kontent/test bilan bir vaqtda ishlashi uchun yuqoridagi CPU/RAM yetarli — og'ir yuk faqat AI'da
- Diskda joy: audio/video darslar + kursant speaking yozuvlari yig'iladi — 1TB'dan boshlash, backup diski alohida

## 8. Arxitektura

```mermaid
graph TB
    subgraph LAN
        K1[Kursant brauzeri] --> NG[Nginx]
        K2[Kursant brauzeri] --> NG
        A1[Admin brauzeri] --> NG
    end
    subgraph Server
        NG --> FE[React SPA statik fayllar]
        NG --> API[FastAPI backend]
        API --> DB[(PostgreSQL)]
        API --> FS[Media fayllar diskda]
        API --> Q[AI navbati Celery/Redis]
        Q --> W[Worker jarayoni]
        W --> OL[Ollama - Llama 3.3 8B]
        W --> FW[faster-whisper STT]
        W --> PP[Piper TTS]
        W --> LT[LanguageTool server]
    end
```

## 9. Ma'lumotlar bazasi — asosiy jadvallar (eskiz)

- `users` (rol, daraja, XP, streak, kunlik maqsad)
- `courses` → `modules` → `lessons` → `lesson_sections` (turi: text/audio/video/pdf)
- `media_files` (yo'l, turi, hajm, transkript)
- `question_banks`, `questions` (turi, matn, media, to'g'ri javob JSON), `question_options`
- `tests` (sozlamalar), `test_questions`
- `user_lesson_progress` (kursant + dars: qulflangan/ochiq/tugatilgan, yulduzlar, eng yaxshi ball, urinishlar soni) — **o'quv yo'lining holati shu jadvalda**
- `badges`, `user_badges` (yutuqlar/nishonlar)
- `attempts` (urinish), `answers` (javob, ball, AI feedback JSON)
- `writing_submissions`, `speaking_submissions` (audio yo'li, transkript, metrikalar, AI ball, o'qituvchi balli, status: navbatda/baholangan/tasdiqlangan)
- `vocab_sets`, `vocab_words`, `user_vocab_progress` (SRS: interval, keyingi takror sanasi, e-faktor)
- `activity_log` (analitika uchun: kim, qachon, nima qildi)

## 10. Ish bosqichlari (roadmap)

### Faza 0 — Poydevor (1–2 hafta)
- [ ] Loyiha strukturasi, Docker Compose, CI bo'lmasa ham lokal build skriptlari
- [ ] PostgreSQL sxema (asosiy jadvallar), migratsiyalar (Alembic)
- [ ] Auth (login, JWT/session, rollar), foydalanuvchi CRUD (admin panel boshlanishi)
- [ ] Fayl yuklash servisi (validatsiya, saqlash, Nginx orqali berish)

### Faza 1 — Kontent + Test dvigateli (3–4 hafta) → **birinchi ishlaydigan versiya**
- [ ] Admin: kurs/modul/dars yaratish, bo'limlar (matn/audio/video/PDF)
- [ ] Kursant: o'quv yo'li (path) sahifasi — qulflangan/ochiq darslar xaritasi, dars ko'rish, audio/video pleer
- [ ] Test dvigateli: MCQ, True/False, gap-fill, matching + avtomatik tekshirish
- [ ] Ochilish logikasi: dars tugatilsa keyingisi ochiladi, o'tish bali, yulduzlar, checkpoint-test, urinishlar, natija sahifasi
- [ ] Listening va Reading modullari shu asosda to'liq ishlaydi

### Faza 2 — Grammar, Vocabulary, Analitika (2–3 hafta)
- [ ] Grammar mavzulari + mashqlar
- [ ] Vocabulary: to'plamlar, flashcard, SRS algoritmi
- [ ] Kursant dashboard: progress, radar diagramma, tarix
- [ ] Gamifikatsiya: XP, streak, kunlik maqsad, leaderboard, nishonlar (badges)
- [ ] Admin analitika: guruh jadvali, zaif mavzular, eksport (xlsx)
- [ ] Darajalash (placement) testi

### Faza 3 — Lokal AI: Writing + Speaking (3–4 hafta)
- [ ] Ollama + model o'rnatish, navbat (Celery) infratuzilmasi
- [ ] LanguageTool integratsiyasi — writing xatolarini belgilash
- [ ] LLM writing baholash (rubrika, prompt ishlab chiqish, sinash)
- [ ] Mikrofon yozish (brauzer) + yuklash; HTTPS/sozlama masalasini hal qilish
- [ ] faster-whisper transkripsiya + read-aloud solishtirish + ravonlik metrikalari
- [ ] Piper TTS: vocabulary audio, matndan listening material
- [ ] O'qituvchi tasdiqlash oqimi (AI baho → inson tasdiq)

### Faza 4 — Sayqal va joriy etish (1–2 hafta)
- [ ] Yuk sinovi (bir vaqtda N kursant), xatolarni tuzatish
- [ ] Backup skriptlari (DB dump + media), tiklash yo'riqnomasi
- [ ] Server o'rnatish yo'riqnomasi (yangi mashinaga ko'chirish)
- [ ] Admin uchun qo'llanma, kursantlar uchun qisqa yo'riqnoma
- [ ] (Ixtiyoriy) AI savol-generatsiya yordamchisi, AI-tutor chat, fonema-darajali talaffuz (GOP)

**Jami taxminan: 10–15 hafta** (bir kishilik jamoa uchun; parallel ishlansa qisqaradi).

## 11. Xavflar va muhim jihatlar

1. **Mikrofon va HTTPS:** Brauzerlar mikrofonni faqat `https://` yoki `localhost`da ochadi. LAN'da yechim: o'zimiz imzolagan sertifikat (self-signed CA) yaratib, kursant kompyuterlariga bir marta o'rnatib chiqamiz, yoki brauzerda `unsafely-treat-insecure-origin-as-secure` flag sozlanadi. Buni Faza 3 boshida hal qilamiz — eng katta "tuzoq" shu.
2. **AI baho — yordamchi, hakam emas:** Writing/Speaking yakuniy bahosi doim inson tasdig'idan o'tishi kerak, ayniqsa rasmiy baholashda. 8B model ba'zan xato qiladi.
3. **Model fayllarini olib kelish:** Ollama modellari (~5GB), Whisper (~1.5GB), Piper (~100MB), LanguageTool (~1GB) — internet bor joyda yuklab, disk bilan olib boriladi. Buning uchun aniq ro'yxat/skript tayyorlaymiz.
4. **Hech qanday tashqi resurs yo'qligini tekshirish:** build'da CDN link qolib ketsa, internetsiz muhitda sahifa buziladi. Har relizda offline-tekshiruv qilamiz.
5. **Disk to'lishi:** speaking audiolari yig'ilib boradi — eski yozuvlarni arxivlash siyosati kerak.
6. **Vaqt sinxronligi:** internetsiz LAN'da server soati adashsa, "keyingi takror sanasi" (SRS) va test muddatlari buziladi — lokal NTP yoki qo'lda nazorat.

## 12. Ochiq savollar (boshlashdan oldin aniqlashtirish kerak)

1. Serverda **NVIDIA GPU bormi yoki sotib olinadimi?** (AI tezligi bunga bog'liq — 7-bo'limga qarang)
2. **Nechta kursant** bir vaqtda ishlatadi? (50? 200?)
3. Server **Windows'mi yoki Linux** bo'ladi? (Docker/deploy usuliga ta'sir qiladi; Linux afzal)
4. Backend uchun **Python/FastAPI ma'qulmi**, yoki jamoa boshqa stackda kuchlimi (.NET, Node)?
5. Interfeys tillari: faqat **o'zbekcha**mi yoki o'zbek/rus/ingliz almashinadigan bo'lsinmi?
6. Baholash tizimi qanday bo'lsin: **foiz / 5 ballik / CEFR daraja** — rasmiy talab bormi?

---

## Manbalar (research)

- [Best Local LLM Models 2026 (SitePoint)](https://www.sitepoint.com/best-local-llm-models-2026/) va [Best Ollama Models 2026](https://whatllm.org/best-ollama-models) — Llama 3.3 8B tavsiyasi
- [Self-Hosted Whisper in 2026](https://www.digitalapplied.com/blog/local-speech-to-text-whisper-self-hosted-transcription-2026) — faster-whisper offline STT
- [AIoT-Based Framework for Automated English-Speaking Assessment (MDPI)](https://www.mdpi.com/2227-9709/13/2/19) — offline speaking baholash arxitekturasi
- [Piper TTS Setup 2026](https://localaimaster.com/blog/piper-tts-setup-guide) va [Offline Fast CPU Piper TTS (GitHub)](https://github.com/mdmonsurali/Offline-Fast-CPU-PIPER-TTS) — CPU'da tez offline TTS
- [Self-hosted LanguageTool (DEV)](https://dev.to/gardner/self-hosted-languagetool-private-instance-is-an-offline-alternative-to-grammarly-56nh) — offline grammatika tekshiruvi
- [Kaldi gop_speechocean762 retsepti](https://github.com/kaldi-asr/kaldi/blob/master/egs/gop_speechocean762/README.md) va [GOPT (GitHub)](https://github.com/YuanGongND/gopt) — fonema darajasida talaffuz bahosi (2-bosqich)
- [How Ollama Handles Parallel Requests](https://www.glukhov.org/llm-performance/ollama/how-ollama-handles-parallel-requests/) va [Ollama System Requirements 2026](https://localaimaster.com/blog/ollama-system-requirements) — server quvvati va parallel so'rovlar
