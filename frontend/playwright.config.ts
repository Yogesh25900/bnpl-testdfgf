import { defineConfig, devices } from '@playwright/test';

/**
 * The suite is hermetic: every /api/v1 call is intercepted in-browser (see
 * e2e/support/mock-api.ts), so the tests need no backend, no MySQL and no Redis,
 * and can never mutate real data. Only the Vite dev server is started.
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/.output',

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  reporter: [['html', { outputFolder: './e2e/.report', open: 'never' }], ['list']],

  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
