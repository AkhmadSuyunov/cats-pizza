import { defineConfig, devices } from '@playwright/test';

/**
 * Corporate HTTP(S)_PROXY is set on this machine and its NO_PROXY uses `127.*`,
 * which Node/Playwright don't understand. Without this, webServer readiness
 * checks and API requests to 127.0.0.1 go through the proxy and get a 503.
 */
const loopback = 'localhost,127.0.0.1,::1';
for (const key of ['NO_PROXY', 'no_proxy'] as const) {
  process.env[key] = process.env[key] ? `${loopback},${process.env[key]}` : loopback;
}

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: 'http://127.0.0.1:5173',
    /* Скриншот всей страницы в конце каждого UI-теста (успешного и упавшего) — в HTML-отчёте */
    screenshot: { mode: 'on', fullPage: true },
    /* Трейс (шаги, DOM-снимки, сеть) только для упавших тестов */
    trace: 'retain-on-failure',
  },

  /* Configure projects for major browsers */
  projects: [
    // Логин под testUsers.existing и сохранение storageState в playwright/.auth/user.json
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      // По умолчанию тесты гостевые; авторизованные подключают test.use({ storageState: AUTH_FILE })
      dependencies: ['setup'],
    },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  webServer: [
    {
      // Ensure the API server starts on a fixed port and wait for the root URL
      command: 'npm run dev:server',
      url: 'http://127.0.0.1:3001/api/cats',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5173',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: !process.env.CI,
    },
  ],
});
