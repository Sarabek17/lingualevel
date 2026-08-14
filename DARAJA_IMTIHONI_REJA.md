# Daraja imtihoni (Level Exam) — to'liq reja

**Talab (mijoz):** Kursant A1 darajasini tugatgach **100 ta test** topshiradi. Kamida **60 tasini**
to'g'ri yechsa keyingi bosqich (A2) ochiladi. Bu qoida **barcha darajalar** uchun ishlaydi
(A1→A2→B1→B2→C1→C2). Savollarni **o'qituvchi daraja uchun istalgancha yuklaydi** (bank),
lekin imtihonda **100 tasi** tushadi. O'qituvchi **kursant natijalarini ko'rib tura oladi**.
Testda **audio yuklash** ham mumkin bo'lishi kerak.

---

## 1. Qaror qilingan yechim (arxitektura)

Mavjud `testing` moduli (Test/Question/Attempt/Answer) to'liq qayta ishlatiladi — yangi
"imtihon dvigateli" yozilmaydi. `Test.kind = final` + yangi `Test.level` ustuni daraja
imtihonini bildiradi.

| Talab | Yechim |
|---|---|
| 100 ta savol tushadi | `Test.draw_count = 100` (mavjud mexanizm: `random.sample`) |
| kamida 60 ta to'g'ri | `Test.pass_threshold = 60` (foizda; 100 savol → 60 ta) |
| o'qituvchi istalgancha yuklaydi | savol banki = shu testga biriktirilgan savollar (cheklovsiz) |
| natijalarni ko'rish | `Attempt`/`Answer` jadvallari + yangi admin endpointlar |
| audio | `Question.media_id` (allaqachon bor) + admin UI'da yuklash imkoni (yangi) |

### Nega yangi jadval emas?
`Attempt` allaqachon `question_ids` (tushgan 100 ta savol), `score_percent`, `passed`,
`answers` ni saqlaydi. Darajaning "o'tilgan"ligi shu jadvaldan **hosila** sifatida olinadi
(`kind=final` + `passed=true` urinish bormi) — sinxronizatsiya bug'lari bo'lmaydi.

---

## 2. Ma'lumotlar bazasi o'zgarishi (minimal)

1. `tests.level` — `cefr_level` enum, **nullable**, indeksli.
   Faqat `kind=final` uchun to'ldiriladi: bu imtihon qaysi darajaga tegishli.
2. Boshqa jadval **qo'shilmaydi**.

**Migratsiya:** `f7b2c4d6e8a1_level_exams.py` (up/down tekshiriladi).
`cefr_level` enum tipi bazada allaqachon mavjud → `create_type=False` bilan qo'shiladi.

---

## 3. Qulflash (gating) qoidalari — sof funksiyalar

`backend/app/modules/testing/levels.py` (DB'siz, 100% unit-test):

```
LEVEL_ORDER = [A1, A2, B1, B2, C1, C2]
```

* **available_levels** — e'lon qilingan kursi bor darajalar (tartibda).
* **gating_levels** — imtihoni TAYYOR darajalar (test bor va bankda ≥ draw_count savol).
* **passed_levels** — kursant imtihonidan o'tgan darajalar.

**Kirish qoidasi (kaskad):**
1. Ro'yxatdagi birinchi daraja — doim ochiq.
2. `i`-daraja ochiq ⇔ `i-1` ochiq **va** (`i-1` gating emas **yoki** `i-1` o'tilgan).

> **Muhim:** imtihoni sozlanmagan daraja **bloklamaydi**. Shu tufayli mavjud kursantlar
> qulfda qolmaydi; o'qituvchi imtihonni tayyorlagach gating avtomatik yoqiladi.

**Imtihon holati (har daraja uchun):**

| Holat | Ma'nosi |
|---|---|
| `locked` | oldingi daraja o'tilmagan |
| `not_ready` | imtihon sozlanmagan yoki bankda 100 tadan kam savol |
| `lessons_incomplete` | darslar tugallanmagan (X/Y ko'rsatiladi) |
| `available` | topshirish mumkin |
| `passed` | o'tilgan (qayta topshirish mumkin) |

---

## 4. Backend — fayllar

**Yangi (testing moduli ichida):**
* `testing/levels.py` — sof funksiyalar (yuqoridagi qoidalar).
* `testing/exam_repository.py` — final testlar, bank hajmi, urinishlar bo'yicha so'rovlar.
* `testing/exam_service.py` — `LevelExamService` (ContentService + PathService bilan kompozitsiya).
* `testing/exam_schemas.py` — DTO'lar.
* `testing/exam_router.py` — kursant + admin endpointlari.

**O'zgartiriladi:**
* `testing/models.py` — `Test.level`.
* `testing/service.py` — `start_attempt`da daraja qulfini tekshirish; `submit_attempt`da
  `kind=final` uchun natija/XP/hodisa.
* `path/service.py` — `on_level_exam_completed(...)` (XP + streak + hodisa).
* `path/router.py` — yo'l/dars/o'yin endpointlarida daraja tekshiruvi (router kompozitsiyasi).
* `writing/router.py`, `speaking/router.py` — topshirishdan oldin daraja tekshiruvi.
* `core/events.py` — `ActivityCompleted.lesson_id` → `uuid.UUID | None`.
* `notifications/subscriber.py` — "Daraja ochildi!" bildirishnomasi.
* `main.py`, `models_registry.py` — routerni ulash.

### Endpointlar

**Kursant**
| Metod | Yo'l | Vazifa |
|---|---|---|
| GET | `/exams/levels` | daraja xaritasi: holat, darslar X/Y, imtihon ma'lumoti |
| POST | `/exams/levels/{level}/attempts` | imtihonni boshlash (100 savol tushadi) |
| POST | `/testing/attempts/{id}/submit` | mavjud endpoint (o'zgarmaydi) |

**O'qituvchi / admin** (`require_staff`)
| Metod | Yo'l | Vazifa |
|---|---|---|
| GET | `/exams/admin/levels` | barcha darajalar: bank hajmi, tayyorlik, statistika |
| POST | `/exams/admin/levels/{level}/exam` | imtihon sozlamalari (yaratish/yangilash) |
| GET | `/exams/admin/levels/{level}/questions` | bank savollari (sahifalangan) |
| POST | `/exams/admin/levels/{level}/questions` | bitta savol (audio bilan) |
| POST | `/exams/admin/levels/{level}/questions/bulk` | **ommaviy yuklash** (istalgancha) |
| PUT | `/testing/admin/questions/{id}` | savolni tahrirlash (audio biriktirish) — mavjud |
| DELETE | `/exams/admin/levels/{level}/questions/{id}` | bankdan olib tashlash |
| GET | `/exams/admin/levels/{level}/results` | kursantlar kesimida natijalar |
| GET | `/exams/admin/levels/{level}/attempts` | barcha urinishlar ro'yxati |
| GET | `/exams/admin/attempts/{id}` | bitta urinish tafsiloti (savol-javob) |

### Muhim validatsiyalar
* Daraja imtihoniga faqat **avtomatik baholanadigan** savol turlari qo'shiladi
  (`mcq_single, mcq_multi, true_false, gap_fill, matching, ordering`) — shunda 60% mezoni
  bir zumda va aniq hisoblanadi. `writing/speaking` savollari rad etiladi (tushunarli xato).
* Bankda `draw_count` dan kam savol bo'lsa imtihon **boshlanmaydi** (kursantga tushunarli
  xabar, o'qituvchiga "84/100" progress).
* Har daraja uchun bitta faol imtihon.

---

## 5. Frontend — fayllar

**Kursant**
* `pages/student/LevelExamPage.tsx` (`/exam/:level`) — kirish ekrani (qoidalar: 100 savol,
  60% o'tish bali, vaqt) → `ExerciseRunner` (qayta ishlatiladi) → natija + daraja ochilishi.
* `features/level-exam/api/examApi.ts` — `useLevels`, `useStartLevelExam`.
* `pages/student/CoursesPage.tsx` — daraja bosqichlarida qulf/✅/imtihon CTA.
* `features/learning-path/components/PathView.tsx` — darslar tugagach imtihon banneri.

**O'qituvchi**
* `pages/admin/AdminExamsPage.tsx` + `features/admin/level-exams/` —
  3 bo'lim: **Sozlamalar** | **Savollar banki** | **Natijalar**.
  * Bank: "84 / 100" progress, savollar ro'yxati, audio belgisi, o'chirish.
  * Ommaviy yuklash: **Aiken** matn formati (o'qituvchiga eng qulay) yoki JSON —
    brauzerda tahlil qilinadi, "N ta savol topildi" ko'rinishi, so'ng bitta so'rov.
  * Natijalar: kursant, urinishlar, eng yaxshi ball, o'tdi/yiqildi, sana → tafsilot.
* `features/admin/question-builder/components/QuestionForm.tsx` — **audio yuklash/tanlash**
  (dars testlariga ham foyda).
* `AdminLayout` navigatsiyasi + `router.tsx` + `i18n/uz.json`.

### Aiken formati (ommaviy yuklash)
```
What is the capital of the UK?
A. London
B. Paris
C. Rome
ANSWER: A
```

---

## 6. Testlar

* **Unit:** `tests/unit/test_level_gating.py` — kirish kaskadi, holatlar, chegara holatlari.
* **Integratsiya:** `tests/integration/test_level_exam.py` — o'qituvchi imtihon yaratadi →
  100+ savol yuklaydi → kursant darslarni tugatadi → imtihon → 55% (yiqiladi, A2 qulf) →
  qayta topshiradi → 65% (o'tadi, A2 ochiladi) → o'qituvchi natijani ko'radi.
* **E2E (Playwright):** `frontend/e2e/level-exam.spec.ts` — o'qituvchi UI'da imtihon quradi,
  kursant qulflangan darajani ko'radi, imtihonni topshiradi, daraja ochiladi.
* Mavjud testlar (backend 63, e2e 8) buzilmasligi shart.

---

## ✅ BAJARILDI (2026-08-12)

Reja to'liq amalga oshirildi va tekshirildi:

* **Backend:** `tests.level` ustuni + migratsiya `f7b2c4d6e8a1` (up/down jonli bazada
  sinaldi), `levels.py` sof qoidalari, `LevelExamService`, 11 ta yangi endpoint
  (kursant 2 + o'qituvchi 9, imtihonni o'chirish ham bor).
* **Qulf** 6 ta kirish nuqtasida: kurs yo'li, dars, o'yin natijasi, test boshlash,
  writing, speaking. O'qituvchi/admin qulfga tushmaydi.
* **Frontend:** kursant — `/exam/:level` sahifasi, kurslar sahifasida qulf va imtihon
  chizig'i, natijada daraja ochilishi; o'qituvchi — `/admin/exams` (sozlamalar,
  savollar banki, Aiken/JSON ommaviy yuklash, audio, kursant natijalari + urinish
  tafsiloti).
* **Testlar:** backend **92/92** (23 yangi), Playwright **10 passed / 2 skipped**
  (4 marta ketma-ket), ruff/tsc/build/offline toza.
* **Yo'l-yo'lakay topilgan ishlab chiqarish bug'i tuzatildi:** tranzaksiya javob
  mijozga ketgandan KEYIN commit qilinardi (FastAPI `yield` bog'liqligi semantikasi),
  shu bois "yarat → darhol ishlat" yuk ostida 404 berardi. `DbCommitMiddleware`
  qo'shildi (`core/db.py`), real uvicorn'da tartib o'lchab tasdiqlandi.

## 7. Bosqichlar

1. Migratsiya + model + sof funksiyalar + unit testlar
2. Repository + service + sxemalar + routerlar (kursant + admin)
3. Gating'ni barcha kirish nuqtalarida yoqish
4. Integratsiya testlari
5. Frontend: kursant oqimi
6. Frontend: o'qituvchi paneli (bank + ommaviy yuklash + audio + natijalar)
7. E2E testlar + jonli stackda tekshirish
8. Hujjatlar (ARXITEKTURA.md, TOPSHIRISH.md) yangilanadi
