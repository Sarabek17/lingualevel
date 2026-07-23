# EnglishTeacher — Frontend (Kursant + Admin SPA)

Harbiy kursantlar uchun **offline (LAN, internetsiz)** ingliz tili platformasining
frontend qismi. Duolingo uslubidagi, geymifikatsiyalangan, React + TypeScript + Vite SPA.

## Texnologiyalar

- **React 18 + TypeScript + Vite**
- **TanStack Query** — server holati (kesh, polling, invalidatsiya)
- **Zustand** — global klient holati (faqat auth sessiya)
- **axios** — HTTP (Bearer token, 401→refresh→retry)
- **react-router-dom v6** — rol asosidagi routing (kursant / admin)
- **recharts** — dashboard radar diagrammasi
- Uslublar — **oddiy CSS** (CSS o'zgaruvchilari + CSS Modules). UI kutubxona yo'q (yengil bundle).

> **OFFLINE kafolat:** hech qanday CDN, Google Fonts yoki tashqi URL ishlatilmaydi.
> Faqat lokal tizim shriftlari. `npm run build` dan keyin `npm run check-offline`
> bundle'da tashqi URL yo'qligini tekshiradi.

## Ishga tushirish

```bash
npm install
npm run dev        # http://localhost:5173 (backendga /api va /health proksi qilinadi)
```

Backend `http://localhost:8000` da ishlab turishi kerak (Vite dev-server proksi qiladi).

### Boshqa skriptlar

```bash
npm run build          # tsc -b && vite build  -> dist/
npm run preview        # build natijasini ko'rish
npm run typecheck      # tsc --noEmit
npm run check-offline  # dist/ ichida tashqi URL borligini tekshiradi (build'dan keyin)
```

## Fayl arxitekturasi (feature-sliced — ARXITEKTURA.md §6)

```
src/
├── app/          # ilova skeleti: App, router, providers, guards, layouts, i18n
├── shared/       # domen bilmaydigan qismlar
│   ├── api/      # axios client + qo'lda yozilgan API tiplari
│   ├── ui/       # dizayn-tizim: Button, Card, Modal, Toast, StarRating, ...
│   ├── media/    # auth bilan yuklanadigan media (Audio/Video/Pdf/Image/SmartMedia)
│   ├── hooks/    # usePolling, useDebounce, useMediaBlob
│   └── lib/      # format, constants, markdown
├── features/     # har feature: api/, components/, (hooks/, model/)
│   ├── auth/
│   ├── learning-path/       # ❤ o'quv yo'li xaritasi
│   ├── lesson-player/       # dars kontenti (matn/audio/video/pdf/rasm)
│   ├── exercise-runner/     # ❤ test dvigateli + question-types/ + registry.ts
│   ├── gamification/        # XP, streak, kunlik maqsad, badge, leaderboard
│   ├── vocab-trainer/       # SRS flashcard sessiya
│   ├── writing-workbench/   # matn editor + AI feedback (grammatik xatolar inline)
│   ├── speaking-recorder/   # MediaRecorder + AI report
│   ├── student-dashboard/   # radar diagramma + tarix
│   └── admin/               # content-builder, question-builder, media-library,
│                            #   users-management, review-queue, analytics
├── pages/        # ingichka: layout + feature kompozitsiyasi
│   ├── student/
│   ├── admin/
│   └── LoginPage.tsx
└── styles/       # tokens.css (dizayn tokenlari) + global.css
```

## Asosiy kursant oqimi (to'liq ishlaydi)

`Login → Kurslar → O'quv yo'li → Dars → Mashq → Natija → Yangi dars ochildi → Dashboard`

## Muhim eslatmalar / farazlar

Quyidagi backend bo'shliqlari **hal qilindi va endpointlarga ulandi** (dastlab vaqtinchalik
yechim ishlatilgan edi):

1. ✅ **Kursant uchun kurs ro'yxati** — backend `GET /learn/courses` (faqat e'lon qilingan
   kurslar) qo'shildi; `CoursesPage` shuni ishlatadi.

2. ✅ **Dars → test bog'lanishi** — backend `GET /learn/lessons/{id}` javobiga `test_id`
   qo'shildi; `LessonPage` shuni ishlatadi (barcha brauzerlarda ishlaydi). `?test=<id>`
   query param zaxira sifatida qoladi.

3. ✅ **Speaking uchun media yuklash** — `POST /media` endi autentifikatsiyalangan kursantga
   audio yuklashga ruxsat beradi (staff hamma turni, kursant faqat audio). `SpeakingRecorder`
   ishlaydi.

Qolgan kichik cheklovlar:

4. **Media ro'yxati endpointi yo'q** (faqat `POST /media`, `GET /media/{id}`). Media
   sahifasi shu sessiyada yuklangan fayllarni ko'rsatadi (ID nusxalash bilan).

5. **Mikrofon HTTPS talab qiladi.** `getUserMedia` faqat `https://` yoki `localhost`da
   ishlaydi. Aks holda `SpeakingRecorder` do'stona ogohlantirish ko'rsatadi (LOYIHA_REJASI §11).
