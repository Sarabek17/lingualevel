import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

/**
 * Daraja imtihoni to'liq oqimi (mijoz talabi) brauzerda:
 *
 *  1. O'qituvchi admin panelida C2 daraja imtihonini yaratadi va savollarni
 *     OMMAVIY (Aiken matni) yuklaydi → bank "tayyor" bo'ladi.
 *  2. Kursant darajaning darsini tugatgach imtihon ochiladi, topshiradi va o'tadi.
 *  3. O'qituvchi natijalar jadvalida kursant ballini ko'radi.
 *  4. Qulflash: imtihoni tayyor darajadan o'tilmaguncha keyingi daraja yopiq.
 *
 * Nega C2? Haqiqiy ALC kontenti A1..C1 darajalarda — C2 bo'sh, shu bois test
 * hech qanday mavjud kursga ta'sir qilmaydi. Test oxirida hamma narsa tozalanadi.
 */

const API = 'https://localhost/api/v1';
const LEVEL = 'C2';

// Aiken formati — o'qituvchi shu ko'rinishda yuzlab savol yuklashi mumkin
const AIKEN = `London is the capital of the UK.
ANSWER: TRUE

Water boils at 100 degrees Celsius.
ANSWER: TRUE

The sun rises in the east.
ANSWER: TRUE

There are seven days in a week.
ANSWER: TRUE`;

let studentUsername = '';

async function token(request: APIRequestContext, username: string, password: string) {
  const r = await request.post(`${API}/auth/login`, { data: { username, password } });
  expect(r.ok(), `login ${username}`).toBeTruthy();
  return (await r.json()).access_token as string;
}

function api(request: APIRequestContext, bearer: string) {
  const headers = { Authorization: `Bearer ${bearer}` };
  return {
    post: async (url: string, data?: unknown) => {
      const res = await request.post(`${API}${url}`, { headers, data: data ?? {} });
      if (!res.ok()) throw new Error(`POST ${url} -> ${res.status()} ${await res.text()}`);
      return res.json();
    },
    get: async (url: string) => {
      const res = await request.get(`${API}${url}`, { headers });
      if (!res.ok()) throw new Error(`GET ${url} -> ${res.status()} ${await res.text()}`);
      return res.json();
    },
    raw: (url: string) => request.get(`${API}${url}`, { headers }),
    del: (url: string) => request.delete(`${API}${url}`, { headers }),
  };
}

async function login(page: Page, username: string, password: string) {
  // Oldingi seansni tozalaymiz — aks holda /login avtomatik boshqa sahifaga o'tadi
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Kirish' }).click();
  // Kursant "/" ga, o'qituvchi/admin "/admin" ga tushadi
  await page.waitForURL(/https:\/\/localhost\/(admin)?$/);
}

/** C2 darajasida bitta darsli kurs + shu darsga mashq testi yaratadi. */
async function seedLevelContent(request: APIRequestContext) {
  const admin = api(request, await token(request, 'admin', 'admin123'));
  const stamp = Date.now();

  // Oldingi (yiqilgan) ishga tushirishlardan qolgan e2e kurslarini olib tashlaymiz —
  // aks holda darajada ortiqcha darslar qolib "darslar tugallanmagan" holati chiqadi.
  const courses = (await admin.get('/content/courses')) as {
    id: string;
    title: string;
    level: string;
  }[];
  for (const c of courses) {
    if (c.level === LEVEL && /^E2E (Exam|Lock) /.test(c.title)) {
      await admin.del(`/content/courses/${c.id}`);
    }
  }

  const course = await admin.post('/content/courses', {
    title: `E2E Exam ${stamp}`,
    description: 'daraja imtihoni e2e',
    level: LEVEL,
    order_index: 95,
  });
  await admin.post(`/content/courses/${course.id}/status`, { status: 'published' });
  const module = await admin.post(`/content/courses/${course.id}/modules`, {
    title: 'Exam Unit',
    description: '',
    order_index: 1,
  });
  await admin.post(`/content/modules/${module.id}/status`, { status: 'published' });
  const lesson = await admin.post(`/content/modules/${module.id}/lessons`, {
    title: 'Exam prep lesson',
    skill: 'grammar',
    order_index: 1,
    is_checkpoint: false,
    pass_threshold: 50,
    xp_reward: 10,
  });
  await admin.post(`/content/lessons/${lesson.id}/status`, { status: 'published' });

  // Darsni tugatish uchun 1 savolli mashq
  const question = await admin.post('/testing/admin/questions', {
    type: 'true_false',
    prompt: 'Exam prep: 2 + 2 = 4?',
    payload: { answer: true },
    points: 1,
  });
  const lessonTest = await admin.post('/testing/admin/tests', {
    title: 'prep',
    kind: 'lesson_exercise',
    lesson_id: lesson.id,
    pass_threshold: 50,
    shuffle_questions: false,
  });
  await admin.post(`/testing/admin/tests/${lessonTest.id}/questions`, {
    question_ids: [question.id],
  });

  // Oldingi ishga tushirishdan qolgan bank savollarini tozalaymiz (hisob aniq bo'lsin)
  const existing = await admin
    .raw(`/exams/admin/levels/${LEVEL}/questions?size=200`)
    .then(async (r) => (r.ok() ? (await r.json()).items : []));
  for (const q of existing as { id: string }[]) {
    await admin.del(`/exams/admin/levels/${LEVEL}/questions/${q.id}`);
  }

  // Har ishga tushirish uchun toza kursant (progress aralashmasin)
  studentUsername = `examstu${stamp}`;
  const student = await admin.post('/users', {
    username: studentUsername,
    full_name: 'E2E Imtihon Kursanti',
    password: 'exam12345',
    role: 'student',
    level: LEVEL,
    daily_xp_goal: 50,
  });

  return {
    courseId: course.id as string,
    lessonTestId: lessonTest.id as string,
    studentId: student.id as string,
  };
}

test.describe.configure({ mode: 'serial' });

test('daraja imtihoni: o‘qituvchi quradi → kursant topshiradi → natija ko‘rinadi', async ({
  page,
  request,
}) => {
  const { courseId, lessonTestId, studentId } = await seedLevelContent(request);

  // ── 1. O'qituvchi: imtihonni yaratadi va savollarni ommaviy yuklaydi ──
  await login(page, 'teacher', 'teacher123');
  await page.goto('/admin/exams');

  // Imtihon avvalgi ishga tushirishdan qolgan bo'lishi mumkin — ikkala holatni qo'llaymiz
  const createBtn = page.getByTestId(`create-exam-${LEVEL}`);
  const openBtn = page.getByTestId(`open-exam-${LEVEL}`);
  await expect(createBtn.or(openBtn)).toBeVisible({ timeout: 15_000 });
  await ((await createBtn.isVisible()) ? createBtn : openBtn).click();
  await expect(page.getByTestId('tab-bank')).toBeVisible();

  // Imtihon o'lchamini kichraytiramiz (e2e uchun 3 savol tushadi, 60% = 2 ta)
  await page.getByTestId('tab-settings').click();
  await page.getByTestId('exam-draw-count').fill('3');
  await page.getByTestId('exam-pass-threshold').fill('60');
  await page.getByTestId('save-exam-settings').click();
  await expect(page.getByText('Sozlamalar saqlandi')).toBeVisible();

  // Ommaviy yuklash (Aiken matni)
  await page.getByTestId('tab-bank').click();
  await page.getByTestId('open-bulk-import').click();
  await page.getByTestId('bulk-text').fill(AIKEN);
  await expect(page.getByTestId('bulk-preview')).toContainText('London is the capital');
  await page.getByTestId('bulk-upload').click();

  // Bank to'ldi — imtihon tayyor
  await expect(page.getByText(/Bankda 4 ta savol/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('imtihon tayyor')).toBeVisible();

  // ── 2. Kursant: darsni tugatadi (API), so'ng imtihonni UI'da topshiradi ──
  const student = api(request, await token(request, studentUsername, 'exam12345'));
  const attempt = await student.post(`/testing/tests/${lessonTestId}/attempts`);
  await student.post(`/testing/attempts/${attempt.attempt_id}/submit`, {
    answers: attempt.questions.map((q: { id: string }) => ({
      question_id: q.id,
      response: { answer: true },
    })),
  });

  await login(page, studentUsername, 'exam12345');
  await page.goto('/courses');

  // Kurslar sahifasida imtihon chizig'i "ochiq" holatda
  const examBar = page.getByTestId(`exam-bar-${LEVEL}`);
  await expect(examBar).toHaveAttribute('data-state', 'available', { timeout: 15_000 });
  await expect(examBar).toContainText('2 ta to‘g‘ri javob');

  await page.getByTestId(`exam-cta-${LEVEL}`).click();
  await page.waitForURL(`https://localhost/exam/${LEVEL}`);
  await expect(page.getByText('3', { exact: false }).first()).toBeVisible();

  await page.getByTestId('start-level-exam').click();

  // 3 ta savolga "To'g'ri" javob beramiz
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: '✓ To‘g‘ri' }).click();
    const next = page.getByRole('button', { name: /Davom etish/ });
    if (await next.isVisible()) await next.click();
    else await page.getByRole('button', { name: /Yakunlash|Tugatish/ }).click();
  }

  // Natija: imtihondan o'tdi
  const outcome = page.getByTestId('level-exam-outcome');
  await expect(outcome).toBeVisible({ timeout: 20_000 });
  await expect(outcome).toHaveAttribute('data-passed', 'true');
  await expect(outcome).toContainText('3 / 3 to‘g‘ri javob');
  await expect(page.getByText(`${LEVEL} daraja imtihonidan o‘tdingiz!`)).toBeVisible();

  // ── 3. O'qituvchi natijani ko'radi ──
  await login(page, 'teacher', 'teacher123');
  await page.goto('/admin/exams');
  await page.getByTestId(`open-exam-${LEVEL}`).click();
  await page.getByTestId('tab-results').click();

  const table = page.getByTestId('exam-results-table');
  await expect(table).toContainText(studentUsername, { timeout: 15_000 });
  await expect(table).toContainText('o‘tdi');
  await expect(table).toContainText('3 ta to‘g‘ri');

  // Urinish tafsiloti (savol-javob)
  await page.getByTestId('open-attempt').first().click();
  await expect(page.getByText(/3 \/ 3 to‘g‘ri/)).toBeVisible();

  // ── Tozalash: test kursi, imtihoni va kursanti (baza ifloslanmasin) ──
  const admin = api(request, await token(request, 'admin', 'admin123'));
  await admin.del(`/content/courses/${courseId}`);
  await admin.del(`/exams/admin/levels/${LEVEL}/exam`);
  await admin.del(`/users/${studentId}`);
});

test('qulflash: imtihoni tayyor darajadan o‘tilmasa keyingi daraja yopiq', async ({ request }) => {
  const admin = api(request, await token(request, 'admin', 'admin123'));
  const stamp = Date.now();

  // C1 darajasi uchun kichik imtihon (2 savol) — bank to'lgach C1 "gating" bo'ladi
  await admin.post(`/exams/admin/levels/C1/exam`, {
    draw_count: 2,
    pass_threshold: 60,
    shuffle_questions: true,
  });
  const bulk = await admin.post(`/exams/admin/levels/C1/questions/bulk`, {
    questions: [1, 2].map((i) => ({
      type: 'true_false',
      prompt: `Gating test ${stamp} #${i}`,
      payload: { answer: true },
      points: 1,
    })),
  });
  expect(bulk.bank_ready).toBeTruthy();

  // C2 darajasida kurs (C1 imtihonidan o'tilmagani uchun yopiq bo'lishi kerak)
  const course = await admin.post('/content/courses', {
    title: `E2E Lock ${stamp}`,
    description: '',
    level: 'C2',
    order_index: 96,
  });
  await admin.post(`/content/courses/${course.id}/status`, { status: 'published' });

  // Yangi kursant C1 imtihonidan o'tmagan → C2 yopiq
  const username = `lockstu${stamp}`;
  const studentUser = await admin.post('/users', {
    username,
    full_name: 'E2E Lock Kursanti',
    password: 'lock12345',
    role: 'student',
    level: 'A1',
    daily_xp_goal: 50,
  });
  const student = api(request, await token(request, username, 'lock12345'));

  const blocked = await student.raw(`/learn/courses/${course.id}/path`);
  expect(blocked.status()).toBe(403);
  expect((await blocked.json()).error.code).toBe('LEVEL_LOCKED');

  const levels = await student.get('/exams/levels');
  const c2 = levels.find((l: { level: string }) => l.level === 'C2');
  expect(c2.accessible).toBe(false);
  expect(c2.blocked_by_level).toBe('C1');

  // ── C1 imtihoni olib tashlanadi → qulf ham yo'qoladi ──
  const removed = await admin.del(`/exams/admin/levels/C1/exam`);
  expect(removed.status()).toBe(204);

  const after = await student.raw(`/learn/courses/${course.id}/path`);
  expect(after.status()).toBe(200);

  // ── Tozalash: test kursi va kursanti ──
  await admin.del(`/content/courses/${course.id}`);
  await admin.del(`/users/${studentUser.id}`);
});
