# Tizim va fayl arxitekturasi

**Loyiha:** Kursantlar uchun offline ingliz tili platformasi (Duolingo uslubida)
**Hujjat maqsadi:** kod yozishda majburiy qoidalar to'plami. Har bir yangi fayl shu strukturaga tushishi shart.
**Bog'liq hujjat:** [LOYIHA_REJASI.md](./LOYIHA_REJASI.md)

---

## 1. Arxitektura tamoyillari (nega shunday qilamiz)

1. **Modulli monolit, mikroservis EMAS.** Bitta LAN serverda ishlaydigan, bitta jamoa qo'llab-quvvatlaydigan tizim uchun mikroservis — ortiqcha murakkablik. Lekin monolit ichida modullar **qat'iy chegaralangan** bo'ladi — kelajakda kerak bo'lsa, istalgan modulni ajratib olish oson.
2. **AI — almashtiriladigan detal.** Backend hech qachon "Ollama"ni to'g'ridan-to'g'ri bilmaydi; u faqat `LLMProvider` interfeysini biladi. Ertaga Llama o'rniga Qwen, Whisper o'rniga boshqa STT kelsa — faqat adapter fayli o'zgaradi, biznes-logika o'zgarmaydi.
3. **AI = asinxron, platforma = sinxron.** Hech bir HTTP so'rov AI javobini kutib turmaydi. AI ishlari navbatga tushadi, natija tayyor bo'lganda status o'zgaradi. Platforma AI o'chiq bo'lsa ham to'liq ishlashda davom etadi (baholash "navbatda" statusida qoladi, xolos).
4. **Qatlamlar bir tomonga qaraydi:** `router → service → repository → model`. Teskari import taqiqlanadi. Biznes-qoidalar faqat `service`da — router "ingichka", repository "ahmoq" (faqat SQL).
5. **Modullar bir-biriga faqat service orqali kiradi.** `testing` moduli `path` modulining repository'siga tegmaydi — faqat `PathService.on_lesson_completed(...)` ni chaqiradi.
6. **Offline — birinchi darajali talab.** Bironta ham CDN, tashqi font, tashqi API yo'q. CI/build bosqichida `grep` bilan tashqi URL borligi tekshiriladi.
7. **Har bir jadvalda audit:** `created_at`, `updated_at`. O'chirish — soft delete (`deleted_at`), chunki o'quv tarixini yo'qotib bo'lmaydi.

## 2. Tizim komponentlari

```mermaid
graph TB
    subgraph Klientlar["LAN klientlari (brauzer)"]
        ST[Kursant SPA]
        AD[Admin SPA]
    end

    subgraph Server["Server (Docker Compose)"]
        NG["Nginx<br/>TLS (self-signed), statik SPA,<br/>media streaming, reverse proxy"]
        API["FastAPI backend<br/>(modulli monolit)"]
        PG[(PostgreSQL)]
        RD[(Redis<br/>broker + kesh)]
        MEDIA[/"Disk: media/<br/>darslar, audio, yozuvlar"/]

        subgraph Workers["Celery workerlar"]
            WGPU["gpu navbati (concurrency 1-2)<br/>LLM + Whisper ishlari"]
            WCPU["cpu navbati (concurrency 4)<br/>Piper TTS, LanguageTool, eksport"]
        end

        OL["Ollama server<br/>Llama 3.3 8B"]
        LT["LanguageTool server"]
    end

    ST -->|HTTPS| NG
    AD -->|HTTPS| NG
    NG -->|/api| API
    NG -->|/media - X-Accel-Redirect| MEDIA
    API --> PG
    API --> RD
    API -->|fayl yozish| MEDIA
    RD --> WGPU
    RD --> WCPU
    WGPU --> OL
    WGPU -->|faster-whisper in-process| WGPU
    WCPU --> LT
    WCPU -->|piper in-process| WCPU
    WGPU --> PG
    WCPU --> PG
```

**Nega shunday:**
- **faster-whisper va Piper** alohida servis emas — worker jarayoni ichida Python kutubxona sifatida ishlaydi (kamroq harakatlanuvchi qism). **Ollama va LanguageTool** alohida servis, chunki ular shunday tarqatiladi.
- **Ikkita Celery navbati** — GPU'ni himoya qilish uchun: `gpu` navbatida bir vaqtda ko'pi bilan 1–2 ish (VRAM cheklovi), `cpu` navbati kengroq. 30 kursant bir vaqtda speaking topshirsa — hammasi tartib bilan navbatdan o'tadi.
- **Media Nginx orqali** (`X-Accel-Redirect`): backend faqat ruxsatni tekshiradi, faylni Nginx uzatadi — Python jarayoni katta fayl uzatish bilan band bo'lmaydi, seek/range so'rovlar (audio orqaga surish) tekin ishlaydi.

## 3. Muhim oqimlar (sequence)

### 3.1. Oddiy test topshirish + darsning ochilishi (AI'siz, sinxron)

```mermaid
sequenceDiagram
    participant K as Kursant (SPA)
    participant A as FastAPI
    participant T as testing.service
    participant P as path.service
    participant DB as PostgreSQL

    K->>A: POST /api/v1/attempts/{id}/submit (javoblar)
    A->>T: submit_attempt()
    T->>T: har savolni grader'lar bilan tekshirish
    T->>DB: attempt + answers saqlash (ball bilan)
    T->>P: on_activity_completed(user, lesson, score)
    P->>DB: user_lesson_progress yangilash
    P->>P: o'tish bali >= 80%? → keyingi darsni ochish
    P->>DB: XP qo'shish, streak yangilash, badge tekshirish
    P-->>T: {unlocked_lesson, xp_gained, new_badges}
    T-->>K: natija + "yangi dars ochildi!" ma'lumoti
```

### 3.1b. Daraja imtihoni va keyingi darajaning ochilishi

Har CEFR darajasi (A1…C2) oxirida yakuniy imtihon: bankdan **100 ta savol
tasodifiy** tushadi, **60%** (ya'ni 60 ta to'g'ri javob) — o'tish chegarasi.
O'tmaguncha keyingi darajaning kurslari qulflangan.

```mermaid
sequenceDiagram
    participant O as O'qituvchi
    participant K as Kursant (SPA)
    participant A as FastAPI
    participant E as testing.exam_service
    participant T as testing.service
    participant DB as PostgreSQL

    O->>A: POST /exams/admin/levels/A1/exam (draw_count=100, pass=60)
    O->>A: POST /exams/admin/levels/A1/questions/bulk (istalgancha savol)
    Note over E: bank >= draw_count → daraja "gating" holatiga o'tadi

    K->>A: GET /exams/levels
    A->>E: student_levels() — kurs/dars holati + qulf + imtihon holati
    E-->>K: A1: darslar 30/30 → imtihon "available"; A2: "locked"

    K->>A: POST /exams/levels/A1/attempts
    A->>E: ensure_can_start() (daraja ochiq? darslar tugagan? bank to'la?)
    A->>T: start_attempt(check_access=False) → 100 savol tasodifiy
    K->>A: POST /testing/attempts/{id}/submit
    T->>T: grader'lar bilan baholash → 60% dan yuqorimi?
    T->>DB: attempt (passed=true)
    T-->>K: {level_exam: {correct: 63/100, unlocked_level: "A2", xp: +200}}
    Note over E: "o'tilgan daraja" attempt'lardan HOSILA — alohida jadval yo'q
```

**Qulflash qoidasi (`testing/levels.py`, sof funksiya):** birinchi daraja doim ochiq;
`i`-daraja ochiq ⇔ `i-1` ochiq **va** (`i-1` ning imtihoni tayyor emas **yoki**
undan o'tilgan). Imtihoni sozlanmagan daraja keyingisini **bloklamaydi** — shu bois
o'qituvchi imtihon tayyorlamaguncha eski kursantlar qulfda qolmaydi.

Qulf HTTP kirish nuqtalarida majburlanadi (router kompozitsiyasi orqali):
kurs yo'li, dars ochish, o'yin natijasi, test boshlash, writing/speaking topshirish.
O'qituvchi/admin qulfga tushmaydi (kontentni ko'ra olishi kerak).

### 3.2. Speaking topshirish (AI, asinxron)

```mermaid
sequenceDiagram
    participant K as Kursant (SPA)
    participant A as FastAPI
    participant Q as Redis (navbat)
    participant W as Celery worker (gpu)
    participant DB as PostgreSQL

    K->>A: POST /api/v1/speaking/submissions (audio blob)
    A->>A: faylni validatsiya, media/ ga saqlash
    A->>DB: submission (status=pending)
    A->>Q: evaluate_speaking.delay(submission_id)
    A-->>K: 202 {status: pending} — "Baho tayyorlanmoqda"
    W->>DB: status=processing
    W->>W: faster-whisper → transkript
    W->>W: metrikalar (so'z/daq, pauzalar, aniqlik %)
    W->>W: LLM (Ollama) → feedback JSON
    W->>DB: status=done, natijalar
    K->>A: GET /submissions/{id} (polling, 5s)
    A-->>K: {status: done, transkript, ball, feedback}
```

> Polling (5 soniyada bir so'rov) — LAN'da WebSocket'dan soddaroq va yetarli. Agar keyin "jonli" kerak bo'lsa, SSE qo'shamiz — arxitektura bunga to'sqinlik qilmaydi.

## 4. Repozitoriy ildizi

```
EnglishTeacher/
├── backend/          # FastAPI monolit + Celery workerlar
├── frontend/         # React SPA (kursant + admin bitta bundle, rol bo'yicha routing)
├── infra/            # Nginx, Docker Compose, sertifikatlar, model-yuklash skriptlari
├── docs/             # qo'shimcha hujjatlar (API kelishuvlari, deploy yo'riqnoma)
├── LOYIHA_REJASI.md
├── ARXITEKTURA.md    # shu fayl
└── README.md         # ishga tushirish qisqa yo'riqnomasi
```

## 5. Backend fayl arxitekturasi

```
backend/
├── pyproject.toml               # uv/poetry; ruff + mypy sozlamalari shu yerda
├── alembic.ini
├── .env.example                 # barcha env o'zgaruvchilar hujjati sifatida
├── alembic/
│   └── versions/                # migratsiyalar — faqat alembic orqali, qo'lda SQL yo'q
├── app/
│   ├── main.py                  # app factory: create_app() — router'larni ulaydi
│   │
│   ├── core/                    # ── cross-cutting, domenga tegmaydi ──
│   │   ├── config.py            # pydantic-settings; hamma sozlama faqat shu orqali
│   │   ├── db.py                # engine, session factory, Base
│   │   ├── security.py          # argon2 hash, JWT yaratish/tekshirish
│   │   ├── deps.py              # get_db, get_current_user, require_role("admin")
│   │   ├── exceptions.py        # AppError ierarxiyasi + bitta global handler
│   │   ├── pagination.py        # Page[T] generik javob
│   │   ├── events.py            # in-process domen hodisalari (pub/sub, sodda)
│   │   └── logging.py           # structlog, request_id middleware
│   │
│   ├── modules/                 # ── domen modullari: har biri bir xil skelet ──
│   │   │                        #    router.py    - HTTP, ingichka, faqat DTO<->service
│   │   │                        #    service.py   - biznes-qoidalar, tranzaksiya chegarasi
│   │   │                        #    repository.py- faqat SQL/ORM so'rovlar
│   │   │                        #    models.py    - SQLAlchemy jadvallar
│   │   │                        #    schemas.py   - Pydantic DTO (in/out alohida)
│   │   │
│   │   ├── users/               # auth, foydalanuvchilar, rollar
│   │   ├── content/             # kurs → modul → dars → bo'lim (section; game turi = payload JSONB)
│   │   ├── media/               # yuklash, validatsiya, saqlash, berish (X-Accel)
│   │   ├── path/                # ❤ o'quv yo'li: ochilish, XP, streak, badge, leaderboard
│   │   │   ├── ...standart skelet...
│   │   │   ├── unlock.py        # ochilish qoidalari — sof funksiya, testlash oson
│   │   │   └── srs_clock.py     # server vaqti bilan ishlash (streak/SRS uchun yagona nuqta)
│   │   ├── testing/             # savollar banki, testlar, urinishlar, DARAJA IMTIHONI
│   │   │   ├── ...standart skelet...
│   │   │   ├── levels.py        # daraja qulflash qoidalari — sof funksiya (unit-test)
│   │   │   ├── exam_service.py  # LevelExamService: bank, qulf, natijalar (content+path bilan kompozitsiya)
│   │   │   ├── exam_repository.py, exam_schemas.py, exam_router.py
│   │   │   └── graders/         # savol turi = bitta grader (strategy pattern)
│   │   │       ├── base.py      # Grader protokoli: grade(question, answer) -> Score
│   │   │       ├── mcq.py, gap_fill.py, matching.py, ordering.py, true_false.py
│   │   │       └── registry.py  # turi → grader mapping
│   │   ├── vocab/               # so'z to'plamlari, flashcard, SM-2 SRS
│   │   │   └── sm2.py           # SRS algoritmi — sof funksiya
│   │   ├── writing/             # insho topshirish, AI+inson baholash oqimi
│   │   ├── speaking/            # audio topshirish, AI+inson baholash oqimi
│   │   ├── notifications/       # in-app bildirishnomalar (eslatma/nishon/tasdiq/kurs)
│   │   │   ├── reminders.py     # rotatsion eslatma matnlari — sof funksiya
│   │   │   ├── subscriber.py    # hodisalarni tinglab xabar yaratadi
│   │   │   └── tasks.py         # Celery beat: kunlik eslatma + streak ogohlantirishi
│   │   ├── analytics/           # dashboardlar, hisobotlar, xlsx eksport
│   │   └── ai/                  # ── AI orkestratsiya (domen emas, texnik modul) ──
│   │       ├── ports.py         # interfeyslar: LLMProvider, STTProvider, TTSProvider, GrammarChecker
│   │       ├── adapters/
│   │       │   ├── ollama_llm.py        # LLMProvider impl (httpx → Ollama)
│   │       │   ├── whisper_stt.py       # STTProvider impl (faster-whisper, lazy-load)
│   │       │   ├── piper_tts.py         # TTSProvider impl
│   │       │   └── languagetool.py      # GrammarChecker impl (httpx → LT server)
│   │       ├── prompts/                 # LLM promptlar — koddan ALOHIDA .md fayllar
│   │       │   ├── writing_feedback.md  # (versiyalanadi, o'zgartirish uchun kod bilmash kerak emas)
│   │       │   └── speaking_feedback.md
│   │       ├── schemas.py               # AI natija DTO'lari (WritingFeedback, SpeakingReport)
│   │       └── tasks.py                 # Celery tasklar: evaluate_writing, evaluate_speaking,
│   │                                    #   generate_tts, suggest_questions
│   │
│   └── worker.py                # Celery app: navbatlar (gpu/cpu), retry siyosati
│
├── tests/
│   ├── conftest.py              # test DB (sqlite yoki pg), fikstura zavodlari
│   ├── unit/                    # graders, unlock, sm2 — sof funksiyalar (tez)
│   └── integration/             # API testlar (httpx AsyncClient), AI mock bilan
│
└── scripts/
    ├── create_admin.py          # birinchi admin yaratish
    ├── seed_demo.py             # demo kontent (dev uchun)
    ├── seed_alc.py              # ALC darsliklaridan asosiy kontent importi
    ├── alc_content/             # bookNN/lessonN.json — tayyorlangan darslar
    └── check_offline.py         # buildda tashqi URL qidiradi (CDN qochqinlari)
```

### ALC kontent importi (`scripts/seed_alc.py`)

Klient bergan 30 ta ALC (American Language Course) darsligi platformaning asosiy
o'quv kontenti. Manba `alc_content/bookNN/lessonN.json` fayllarida — har dars
sarlavha, bo'limlar (`text` markdown / `audio` / `game` / `writing` / `speaking`),
lug'at va test savollari bilan.

- **Daraja taqsimoti** (klient talabi): Books 1-6 = A1, 7-12 = A2, 13-18 = B1,
  19-24 = B2, 25-30 = C1. Har kitob = bitta modul, har dars = bitta Lesson;
  5-dars (Review) = `is_checkpoint` (o'tmasdan keyingi modul ochilmaydi).
- **Audio**: `ALC_MEDIA_DIR` (standart `/app/alc_media`, compose'da bind mount)
  papkasidagi mp3 fayllar `MediaService` orqali media volume'ga yoziladi va
  audio bo'limga biriktiriladi. Papka bo'sh bo'lsa import ogohlantirish bilan
  audiosiz davom etadi.
- **Idempotent**: mavjud kitob moduli o'tkazib yuboriladi; `--replace` bayrog'i
  eski modulni (va darslarini) soft-delete qilib qaytadan yozadi.
- Import oldidan **validator** ishlaydi: bo'lim/o'yin/savol payload formatlari,
  crossword uchun so'z uzunligi, audio fayl mavjudligi. Xato bo'lsa import
  umuman boshlanmaydi (yarim holat bo'lmasligi uchun).

Ishga tushirish: `python -m scripts.seed_alc [--books 1-30] [--replace] [--validate-only]`

### Backend qat'iy qoidalari

| Qoida | Sabab |
|---|---|
| Router'da biznes-logika yo'q — faqat DTO validatsiya + service chaqiruv | Testlash va qayta ishlatish |
| Service'lar boshqa modulning repository'sini import qilmaydi | Modul chegarasi buziladi |
| Tranzaksiya chegarasi — bitta service metodi (bitta HTTP so'rov = bitta commit) | Yarim-holatlar bo'lmasin |
| AI adapterlarga faqat `ai/ports.py` interfeyslari orqali murojaat | Almashtiriladigan AI (1-tamoyil) |
| Celery task = ingichka: ID oladi, service chaqiradi. Logika taskda emas | Retry xavfsiz, testlash oson |
| Har task **idempotent**: qayta ishga tushsa natija ikkilanmaydi (status tekshiradi) | Retry/qayta ishga tushishda |
| Promptlar `.md` faylda, kodda emas | Metodist ham o'zgartira oladi |
| `unlock.py`, `sm2.py`, `graders/` — sof funksiyalar, DB'siz | Eng muhim logika 100% unit-test qoplanadi |

### Domen hodisalari (modullararo bog'lanishni yechish)

`testing` tugadi → `path`ga xabar kerak. To'g'ridan-to'g'ri chaqiruv o'rniga `core/events.py` dagi sodda in-process bus:

```
ActivityCompleted(user_id, lesson_id, activity_type, score)
  → path moduli tinglaydi: progress, ochilish, XP, badge
  → analytics moduli tinglaydi: activity_log yozadi
```

Bu bilan `testing` moduli `path` va `analytics` mavjudligini umuman bilmaydi. (Bus — oddiy sinxron dispatcher, ~40 qator; Kafka-namo narsalar keltirilmaydi.)

## 6. Frontend fayl arxitekturasi

Feature-sliced yondashuv: kod sahifa bo'yicha emas, **funksiya bo'yicha** guruhlanadi. Kursant va admin bitta SPA (bitta build, rol bo'yicha routing) — LAN'da ikkita alohida frontend saqlash ortiqcha.

```
frontend/
├── package.json
├── vite.config.ts               # build sozlamalar; bundle'da tashqi URL yo'qligini tekshirish
├── index.html
├── public/
│   └── fonts/                   # shriftlar LOKAL (Google Fonts YO'Q)
└── src/
    ├── main.tsx
    ├── app/                     # ── ilova skeleti ──
    │   ├── App.tsx
    │   ├── router.tsx           # marshrutlar + rol guard (kursant/admin)
    │   ├── providers.tsx        # QueryClient, AuthProvider, ThemeProvider
    │   └── i18n/                # uz.json, ru.json, en.json — lokal
    │
    ├── shared/                  # ── domen bilmaydi, hamma joyda ishlatiladi ──
    │   ├── api/
    │   │   ├── client.ts        # axios instance: baseURL, token, 401 interceptor
    │   │   └── types.gen.ts     # OpenAPI'dan generatsiya (openapi-typescript, offline)
    │   ├── ui/                  # dizayn-tizim ustidan o'ramlar: Button, Card, Modal, EmptyState
    │   ├── hooks/               # useDebounce, usePolling(submission status uchun), ...
    │   └── lib/                 # formatlash, konstantalar
    │
    ├── features/                # ── har feature: o'z api/, components/, hooks/, model/ ──
    │   ├── auth/                # login forma, sessiya holati
    │   ├── learning-path/       # ❤ yo'l xaritasi: dars doiralari, qulflar, yulduzlar, animatsiya
    │   ├── lesson-player/       # dars kontenti: matn, audio pleer (tezlik, replay limit), video, PDF
    │   ├── exercise-runner/     # ❤ test dvigateli UI
    │   │   └── question-types/  # har savol turi = alohida komponent
    │   │       ├── McqQuestion.tsx, GapFillQuestion.tsx, MatchingQuestion.tsx,
    │   │       ├── OrderingQuestion.tsx, TrueFalseQuestion.tsx
    │   │       └── registry.ts  # turi → komponent mapping (backend graders bilan simmetrik)
    │   ├── vocab-trainer/       # flashcardlar, SRS sessiya, "mening lug'atim"
    │   ├── writing-workbench/   # matn editor, so'z hisoblagich, LT xatolarini chizish, feedback ko'rinishi
    │   ├── speaking-recorder/   # MediaRecorder, to'lqin vizualizatsiya, qayta yozish, natija polling
    │   ├── gamification/        # XP bar, streak alangasi, badge toast, leaderboard
    │   ├── student-dashboard/   # progress, radar diagramma, tarix
    │   └── admin/               # admin faqat shu papkada
    │       ├── content-builder/ # kurs/modul/dars konstruktor, drag-drop tartib
    │       ├── question-builder/# savol formalari, AI-taklif oqimi (taklif → tahrir → tasdiq)
    │       ├── media-library/   # yuklangan fayllar boshqaruvi
    │       ├── users-management/
    │       ├── review-queue/    # writing/speaking AI baholarini tasdiqlash navbati
    │       └── analytics/       # jadvallar, grafiklar, xlsx eksport tugmasi
    │
    ├── pages/                   # ingichka: layout + feature'larni joylashtirish, xolos
    │   ├── student/             # PathPage, LessonPage, VocabPage, DashboardPage, ...
    │   ├── admin/               # AdminCoursesPage, AdminUsersPage, ...
    │   └── LoginPage.tsx
    │
    └── styles/                  # global css, dizayn tokenlar
```

### Frontend qat'iy qoidalari

- **Server holati = TanStack Query** (kesh, polling, invalidatsiya). **Global klient holati = Zustand** (faqat auth sessiya + UI mayda narsalar). Redux keltirilmaydi.
- `pages/` hech qanday biznes-logika saqlamaydi — faqat kompozitsiya. Logika `features/` ichida.
- `features/` bir-birini import qilmaydi; umumiy narsa kerak bo'lsa → `shared/`ga tushadi.
- API tiplar qo'lda yozilmaydi — backend OpenAPI'dan `types.gen.ts` generatsiya qilinadi (build skripti, offline ishlaydi). Backend o'zgarsa frontend kompilyatsiyada sinadi — bu bizga kerak.
- Har savol turi mustaqil komponent + `registry.ts` — yangi savol turi qo'shish = 1 komponent + 1 grader, boshqa joyga tegilmaydi.

## 7. Infra fayl arxitekturasi

```
infra/
├── docker-compose.yml           # bazaviy: nginx, api, worker-cpu, postgres, redis, languagetool
├── docker-compose.gpu.yml       # override: worker-gpu + ollama (GPU'li serverda qo'shiladi)
├── docker-compose.dev.yml       # dev: hot-reload, ochiq portlar
├── .env.example                 # parollar, portlar, model nomlari
├── nginx/
│   ├── nginx.conf               # TLS, SPA fallback, /api proxy, /media internal, gzip, client_max_body_size
│   └── certs/                   # o'zimiz imzolagan CA + server sertifikat (mikrofon uchun HTTPS!)
│       └── README.md            # CA'ni kursant kompyuterlariga o'rnatish yo'riqnomasi
├── models/                      # AI modellari (git'ga KIRMAYDI, .gitignore)
│   ├── ollama/                  # llama3.3:8b blob'lari
│   ├── whisper/                 # faster-whisper small/medium
│   └── piper/                   # en_US-lessac-medium.onnx
└── scripts/
    ├── download_models.{sh,ps1} # INTERNET BOR mashinada: hamma modelni models/ ga yig'adi
    ├── backup.{sh,ps1}          # pg_dump + media rsync → tashqi disk (cron/schedule)
    ├── restore.{sh,ps1}
    └── make_certs.{sh,ps1}      # CA + sertifikat generatsiya
```

### Docker Compose xizmatlari

| Xizmat | Image/asos | Vazifa | Resurs |
|---|---|---|---|
| `nginx` | nginx:alpine | TLS, SPA, media, proxy | minimal |
| `api` | backend Dockerfile | FastAPI (uvicorn, 2–4 worker) | 2 CPU, 2GB |
| `worker-cpu` | o'sha image | Celery `cpu` navbati: Piper, LT, eksport | 2 CPU, 2GB |
| `worker-gpu` | o'sha image + CUDA | Celery `gpu` navbati: Whisper, LLM chaqiruvlar | GPU, 8GB |
| `ollama` | ollama/ollama | LLM server (modellar volume'dan) | GPU (worker bilan bo'lishadi) |
| `languagetool` | erikvl87/languagetool | Grammatika HTTP API | 2GB (Java) |
| `postgres` | postgres:16 | Ma'lumotlar bazasi | 1GB |
| `redis` | redis:alpine | Celery broker + natija keshi | minimal |

> GPU'siz serverda: `docker-compose.gpu.yml` ulanmaydi, `worker-cpu` hamma navbatni oladi, Whisper `small` (int8) va LLM 3B modelga tushiriladi — sekin, lekin ishlaydi. Bu **graceful degradation** — konfiguratsiya bilan hal bo'ladi, kod o'zgarmaydi.

## 8. API konvensiyalari

- Bazaviy yo'l: `/api/v1/...`; resurslar ko'plikda: `/courses/{id}/lessons`
- Auth: JWT access (30 daq) + refresh (14 kun, httpOnly cookie). LAN bo'lsa ham — parollar argon2, login rate-limit
- Javob konverti xatolar uchun yagona: `{"error": {"code": "LESSON_LOCKED", "message": "...", "details": {}}}` — frontend `code` bo'yicha i18n xabar ko'rsatadi
- Ro'yxatlar: `?page=1&size=20` → `{items, total, page, size}`
- Asinxron resurslar (writing/speaking submission): `status` maydoni `pending | processing | done | failed | approved` — frontend shu bo'yicha polling qiladi
- Fayl yuklash: `multipart/form-data`, MIME sniffing (magic bytes) bilan tekshiriladi, kengaytmaga ishonilmaydi
- **Tranzaksiya javob jo'natilishidan oldin commit qilinadi** (`DbCommitMiddleware`).
  `yield` li FastAPI bog'liqligining exit kodi javobdan KEYIN ishlagani uchun
  "yarat → darhol ishlat" ketma-ketligi yuk ostida 404 berardi (e2e'da tutildi)
- OpenAPI sxemasi build vaqtida `frontend/src/shared/api/types.gen.ts` ga aylanadi

## 9. Xavfsizlik (yopiq LAN bo'lsa ham)

1. RBAC dependency'lar: `require_role("admin")` — har admin endpoint'da, "unutib qo'yish" imkonsiz (router-darajali default)
2. Kursant faqat **o'z** progressi/submissionlarini ko'ra oladi — repository darajasida `user_id` filtri majburiy
3. Media URL'lar to'g'ridan-to'g'ri ochiq emas: `/api/v1/media/{id}` → ruxsat tekshiruvi → `X-Accel-Redirect` (ichki yo'l)
4. Yuklangan fayllar hech qachon bajarilmaydi, nom UUID bilan almashtiriladi, `Content-Disposition` to'g'ri qo'yiladi
5. Test javoblari (to'g'ri javob) API javobida kursantga **hech qachon** ketmaydi — grader faqat serverda; frontend faqat natijani oladi
6. Parol siyosati va login urinish limiti (Redis hisoblagich)

## 10. Konfiguratsiya

Barcha sozlamalar — env o'zgaruvchilar orqali (`pydantic-settings`), `.env.example` hujjat vazifasini bajaradi:

```
DATABASE_URL, REDIS_URL
JWT_SECRET, ACCESS_TTL, REFRESH_TTL
MEDIA_ROOT=/data/media          MAX_UPLOAD_MB=500
OLLAMA_URL=http://ollama:11434  LLM_MODEL=llama3.3:8b
WHISPER_MODEL=medium            WHISPER_DEVICE=cuda      # yoki cpu
PIPER_VOICE=en_US-lessac-medium
LANGUAGETOOL_URL=http://languagetool:8010
PASS_THRESHOLD_DEFAULT=80       # dars o'tish bali (admin UI'dan ham o'zgaradi)
```

## 11. Testlash strategiyasi

| Daraja | Nima | Vosita |
|---|---|---|
| Unit (ko'p) | graders, unlock qoidalari, SM-2, metrikalar hisoblash — sof funksiyalar | pytest, DB'siz, millisekundlar |
| Integration (o'rtacha) | API oqimlari: login → dars → test → ochilish; AI adapterlar **fake** bilan | pytest + httpx, test DB |
| AI kontrakt (kam) | promptlar kutilgan JSON sxemani qaytaradimi (real model bilan, qo'lda/nightly) | alohida skript |
| E2E (eng kam, keyin) | kursantning to'liq yo'li brauzerda | Playwright |

AI'ga bog'liq testlar CI'da real modelni chaqirmaydi — `ai/ports.py` interfeyslari uchun `FakeLLM`, `FakeSTT` mavjud bo'ladi (deterministik javoblar).

## 12. Asosiy arxitektura qarorlari (ADR qisqacha)

| # | Qaror | Muqobil | Nega bu tanlandi |
|---|---|---|---|
| 1 | Modulli monolit | Mikroservislar | Bitta server, bitta jamoa; chegaralar modul darajasida saqlanadi |
| 2 | FastAPI (Python) | .NET, Node | AI kutubxonalar Python-native; bitta til = soddalik |
| 3 | Bitta SPA (kursant+admin) | Ikki alohida app | Bitta build/deploy; rol guard yetarli; kod almashish oson |
| 4 | Celery + Redis, 2 navbat (gpu/cpu) | FastAPI BackgroundTasks | Retry, ko'rinuvchanlik, GPU concurrency nazorati kerak |
| 5 | Polling (5s) submission statusi uchun | WebSocket/SSE | LAN'da yetarli, soddaroq; keyin SSE qo'shsa bo'ladi |
| 6 | AI ports/adapters | To'g'ridan-to'g'ri chaqiruv | Modellar almashadi; testda fake; GPU'siz rejim |
| 7 | Media disk + Nginx X-Accel | MinIO/S3 | Bitta server; S3 abstraksiyasi hozircha ortiqcha |
| 8 | PostgreSQL boshidanoq | SQLite'dan boshlash | Analitika so'rovlari, parallel yozish, migratsiya og'rig'isiz |
| 9 | Soft delete + activity_log | Qattiq o'chirish | O'quv tarixi — asosiy qiymat, yo'qotib bo'lmaydi |
| 10 | i18n boshidanoq (uz default) | Keyin qo'shish | Keyin qo'shish har doim 10x qimmat |

---

## 13. Keyingi qadam

Ushbu hujjat asosida **Faza 0** boshlanadi:
1. `backend/` va `frontend/` skeletlarini yuqoridagi struktura bo'yicha yaratish
2. Docker Compose (dev) — postgres + redis + api ko'tarilishi
3. Auth + users moduli (birinchi to'liq vertikal kesim: model → repo → service → router → UI)
4. `content` + `path` modullari — birinchi "dars ochildi" oqimigacha
