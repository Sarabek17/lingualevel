import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

/** O'yinli dars to'liq oqimi:
 *  admin API orqali kurs+dars+word_match o'yinini yaratadi,
 *  kursant UI'da o'ynab 100% oladi → dars tugaydi (XP chip). */

const API = 'https://localhost/api/v1';

const PAIRS = [
  { en: 'cat', uz: 'mushuk' },
  { en: 'dog', uz: 'it' },
  { en: 'bird', uz: 'qush' },
];

async function adminToken(request: APIRequestContext): Promise<string> {
  const r = await request.post(`${API}/auth/login`, {
    data: { username: 'admin', password: 'admin123' },
  });
  expect(r.ok()).toBeTruthy();
  return (await r.json()).access_token as string;
}

async function createGameCourse(request: APIRequestContext): Promise<string> {
  const token = await adminToken(request);
  const h = { Authorization: `Bearer ${token}` };
  const stamp = Date.now();

  // Har API chaqiruvi tekshiriladi — aks holda setup jimgina buzilib,
  // test tushunarsiz "element topilmadi" timeout'i bilan yiqiladi.
  const post = async (url: string, data: unknown) => {
    const res = await request.post(url, { headers: h, data });
    if (!res.ok()) {
      throw new Error(`Setup so'rovi muvaffaqiyatsiz: ${url} -> ${res.status()} ${await res.text()}`);
    }
    return res;
  };

  const course = await (
    await post(`${API}/content/courses`, {
      title: `E2E Games ${stamp}`,
      description: 'e2e',
      level: 'A1',
      order_index: 90,
    })
  ).json();
  await post(`${API}/content/courses/${course.id}/status`, { status: 'published' });
  const module = await (
    await post(`${API}/content/courses/${course.id}/modules`, {
      title: 'Games Unit',
      description: '',
      order_index: 1,
    })
  ).json();
  await post(`${API}/content/modules/${module.id}/status`, { status: 'published' });
  const lesson = await (
    await post(`${API}/content/modules/${module.id}/lessons`, {
      title: 'Word Match E2E',
      skill: 'vocabulary',
      order_index: 1,
      is_checkpoint: false,
      pass_threshold: 60,
      xp_reward: 10,
    })
  ).json();
  await post(`${API}/content/lessons/${lesson.id}/sections`, {
    type: 'game',
    order_index: 1,
    body: '',
    payload: { game_type: 'word_match', data: { pairs: PAIRS }, config: {} },
  });
  await post(`${API}/content/lessons/${lesson.id}/status`, { status: 'published' });
  return course.id as string;
}

async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Kirish' }).click();
  await page.waitForURL('https://localhost/');
}

test("o'yinli dars: kursant Word Match o'ynab darsni tugatadi", async ({ page, request }) => {
  const courseId = await createGameCourse(request);
  // Test kursi ro'yxatni ifloslamasin — oxirida o'chiramiz (soft delete)
  test.info().annotations.push({ type: 'cleanup', description: courseId });

  await login(page, 'e2estudent', 'e2epass123');
  await page.goto(`/learn/${courseId}`);

  // Birinchi (ochiq) darsga kirish
  await page.getByText('Word Match E2E').first().click();
  await page.waitForURL(/\/lesson\//);

  // O'yin intro → boshlash
  await expect(page.getByText('Juftini top')).toBeVisible();
  await page.getByRole('button', { name: "O'yinni boshlash" }).click();

  // Har juftni bog'laymiz: chapdan en, o'ngdan uz
  for (const p of PAIRS) {
    await page.getByRole('button', { name: p.en, exact: true }).click();
    await page.getByRole('button', { name: p.uz, exact: true }).click();
  }

  // Natija ekrani: 100% va XP mukofoti (dars tugadi)
  await expect(page.getByText('100%')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/\+\d+ XP/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Dars tugatildi!')).toBeVisible();

  // Tozalash: test kursini o'chiramiz
  const token = await adminToken(request);
  await request.delete(`${API}/content/courses/${courseId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
});
