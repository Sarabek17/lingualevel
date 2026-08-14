import { test, expect, type Page } from '@playwright/test';

async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Kirish' }).click();
  await page.waitForLoadState('networkidle');
}

// Har sahifa xatosiz ochilishini tekshiradi: sidebar brendi ko'rinadi,
// React error-boundary ("Xatolik yuz berdi") yo'q.
async function expectPageOk(page: Page) {
  await expect(page.getByText('LinguaLevel').first()).toBeVisible();
  await expect(page.getByText(/Xatolik yuz berdi|Something went wrong/)).toHaveCount(0);
}

test('kursant tomoni: barcha sahifalar ochiladi', async ({ page }) => {
  await login(page, 'kursant', 'kursant123');
  for (const path of ['/', '/courses', '/vocab', '/stats', '/leaderboard', '/profile']) {
    await page.goto(path);
    await page.waitForTimeout(300);
    await expectPageOk(page);
  }
});

test('o‘qituvchi tomoni: barcha admin sahifalar ochiladi', async ({ page }) => {
  await login(page, 'admin', 'admin123');
  for (const path of [
    '/admin',
    '/admin/users',
    '/admin/content',
    '/admin/exams',
    '/admin/media',
    '/admin/review',
    '/admin/analytics',
  ]) {
    await page.goto(path);
    await page.waitForTimeout(300);
    await expectPageOk(page);
  }
});
