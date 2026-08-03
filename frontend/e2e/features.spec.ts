import { test, expect, type Page } from '@playwright/test';

async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Kirish' }).click();
}

test('kurslar CEFR darajasi bo‘yicha guruhlanadi (A1/A2/C2)', async ({ page }) => {
  await login(page, 'kursant', 'kursant123');
  await page.waitForURL('https://localhost/');
  await page.goto('/courses');

  // Har daraja uchun bo'lim sarlavhasi ko'rinadi (yangi dizaynda daraja
  // matni pill va kurs muqovasida ham bor — birinchisini tekshiramiz)
  await expect(page.getByText('A1', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('A2', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('B1', { exact: true }).first()).toBeVisible();

  // ALC kurslari har biri o'z daraja bo'limida
  await expect(page.getByText(/ALC A1 - Boshlang/)).toBeVisible();
  await expect(page.getByText(/ALC A2 - Elementary/)).toBeVisible();
  await expect(page.getByText(/ALC B1 - Intermediate/)).toBeVisible();
});

test('admin analitikada diagrammalar (recharts) chiziladi', async ({ page }) => {
  await login(page, 'admin', 'admin123');
  await expect(page).toHaveURL(/\/admin/);

  await page.goto('/admin/analytics');

  // Chart sarlavhalari ko'rinadi
  await expect(page.getByText('Daraja taqsimoti')).toBeVisible();
  await expect(page.getByText('Top kursantlar (XP)')).toBeVisible();

  // recharts SVG haqiqatan render bo'lgan (kamida bitta chart yuzasi)
  await expect(page.locator('.recharts-surface').first()).toBeVisible({ timeout: 10_000 });
});

test("o‘qituvchiga foydalanuvchilar bo‘limi ko‘rinmaydi (backend require_admin)", async ({ page }) => {
  await login(page, 'teacher', 'teacher123');
  await expect(page).toHaveURL(/\/admin/);

  // Menyuda ham, panel kartalarida ham bo'lmasligi kerak
  await expect(page.locator('aside').getByText('Foydalanuvchilar')).toHaveCount(0);
  await expect(page.locator('main').getByText('Foydalanuvchilar')).toHaveCount(0);

  // To'g'ridan-to'g'ri URL ham ochilmaydi — xato ekrani o'rniga yo'naltirish
  await page.goto('/admin/users');
  await expect(page).toHaveURL('https://localhost/');
  await expect(page.getByText(/ruxsatingiz yo‘q|ruxsatingiz yo'q/)).toHaveCount(0);
});

test('admin foydalanuvchilar bo‘limini ocha oladi', async ({ page }) => {
  await login(page, 'admin', 'admin123');
  // Login yakunlanmasdan goto qilinsa RequireAuth /login ga qaytaradi
  await expect(page).toHaveURL(/\/admin/);
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: 'Foydalanuvchilar' })).toBeVisible();
  await expect(page.getByText(/ruxsatingiz yo‘q|ruxsatingiz yo'q/)).toHaveCount(0);
});
