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
  await expect(page.getByText('C2', { exact: true }).first()).toBeVisible();

  // Har darajadagi kurs o'z bo'limida
  await expect(page.getByText('Beginner English (Demo)')).toBeVisible();
  await expect(page.getByText('Elementary Drills')).toBeVisible();
  await expect(page.getByText('Advanced Military English')).toBeVisible();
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
