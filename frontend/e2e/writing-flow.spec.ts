import { test, expect, type Page } from '@playwright/test';

const LESSON_ID = process.env.LESSON_ID ?? '';

async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Kirish' }).click();
  await page.waitForLoadState('networkidle');
}

test('mavzuga bog‘langan writing topshirig‘i: kursant dars ichida bajaradi', async ({ page }) => {
  test.skip(!LESSON_ID, 'LESSON_ID env kerak');
  await login(page, 'kursant', 'kursant123');

  // Darsni to'g'ridan-to'g'ri ochamiz (birinchi dars — ochiq)
  await page.goto(`/lesson/${LESSON_ID}`);

  // O'qituvchi yozgan topshiriq (prompt) ko'rinadi
  await expect(page.getByText(/Write about your favorite book/i)).toBeVisible();

  // Matn yozamiz (40+ so'z)
  const essay =
    'My favorite book is a novel about a young traveller who explores many countries. ' +
    'I like it because the story is exciting and the characters feel very real. ' +
    'It taught me that courage and curiosity can change a person completely over time.';
  await page.locator('textarea').first().fill(essay);

  // Yuboramiz
  await page.getByRole('button', { name: 'Baholashga yuborish' }).click();

  // AI baholashdan keyin natija paydo bo'ladi (fake AI + worker orqali)
  await expect(page.getByRole('button', { name: /Yangi matn yozish/ })).toBeVisible({ timeout: 40_000 });
});
