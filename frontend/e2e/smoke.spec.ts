import { test, expect, type Page } from '@playwright/test';

const STUDENT = { username: 'e2estudent', password: 'e2epass123' };

async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Kirish' }).click();
}

test('kursant login qiladi va o‘quv yo‘liga kiradi', async ({ page }) => {
  await login(page, STUDENT.username, STUDENT.password);

  // Login muvaffaqiyatli -> kurslar sahifasi (/)
  await expect(page).toHaveURL('https://localhost/');
  // Demo kurs ko'rinadi
  const course = page.getByText('Beginner English (Demo)').first();
  await expect(course).toBeVisible();

  // Kursga kiramiz -> o'quv yo'li sahifasi
  await course.click();
  await expect(page).toHaveURL(/\/learn\/[0-9a-f-]+$/);
  // Kamida bitta dars tuguni ko'rinadi (birinchi dars ochiq bo'lishi kerak)
  await expect(page.getByText('Unit 1: Greetings')).toBeVisible();
});

const SPEAKING_LESSON_ID = process.env.SPEAKING_LESSON_ID ?? '';

test('mikrofon: dars ichidagi speaking topshirig‘ida getUserMedia + MediaRecorder', async ({ page }) => {
  test.skip(!SPEAKING_LESSON_ID, 'SPEAKING_LESSON_ID env kerak');
  await login(page, STUDENT.username, STUDENT.password);
  await expect(page).toHaveURL('https://localhost/');

  // O'qituvchi mavzuga qo'shgan speaking topshirig'i (dars ichida)
  await page.goto(`/lesson/${SPEAKING_LESSON_ID}`);
  await expect(page.getByText(/Introduce yourself and your role/i)).toBeVisible();

  // Mikrofon bloklanmagan bo'lishi kerak (HTTPS + fake device + ruxsat berilgan)
  await expect(page.getByText("Mikrofonga kirish imkoni bo'lmadi")).toHaveCount(0);

  // Yozib olishni boshlaymiz -> getUserMedia({audio:true}) fake qurilma bilan
  const recordBtn = page.getByRole('button', { name: 'Yozib olish' });
  await expect(recordBtn).toBeEnabled();
  await recordBtn.click();

  // Yozish holati: to'xtatish tugmasi paydo bo'ladi (getUserMedia muvaffaqiyatli)
  const stopBtn = page.getByRole('button', { name: "To'xtatish" });
  await expect(stopBtn).toBeVisible({ timeout: 10_000 });

  // Bir necha soniya yozamiz, keyin to'xtatamiz
  await page.waitForTimeout(1500);
  await stopBtn.click();

  // Yozildi holati: pleyer + "Baholashga yuborish" tugmasi (MediaRecorder blob yaratdi)
  await expect(page.getByRole('button', { name: 'Baholashga yuborish' })).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('audio')).toHaveCount(1);
});
