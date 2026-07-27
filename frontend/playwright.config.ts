import { defineConfig, devices } from '@playwright/test';

/**
 * E2E — ishlab turgan nginx HTTPS stack (https://localhost) ga qarshi.
 * Mikrofon: soxta media qurilma bilan (real ovozsiz) getUserMedia + MediaRecorder
 * pipeline'i haqiqiy brauzerda sinaladi.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: 'https://localhost',
    ignoreHTTPSErrors: true, // self-signed sertifikat
    permissions: ['microphone'],
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        headless: true,
        launchOptions: {
          args: [
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
            '--autoplay-policy=no-user-gesture-required',
          ],
        },
      },
    },
  ],
});
