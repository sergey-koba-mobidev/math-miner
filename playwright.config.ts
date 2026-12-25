import { defineConfig } from '@playwright/test';

const screen = (name: string, width: number, height: number, touch = true) => ({
  name,
  use: { viewport: { width, height }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch },
});

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  timeout: 40_000,
  use: {
    browserName: 'webkit',
    baseURL: process.env.BASE_URL ?? 'http://localhost:4173/math-miner/',
    // A cached build must not hide changes from the tests.
    serviceWorkers: 'block',
  },
  // Outside of docker compose, serve the production build automatically.
  webServer: process.env.BASE_URL ? undefined : {
    command: 'npm run preview',
    url: 'http://localhost:4173/math-miner/',
    reuseExistingServer: true,
  },
  projects: [
    screen('small-phone', 320, 568),
    screen('phone', 390, 664),
    screen('phone-landscape', 750, 342),
    screen('tablet', 810, 1010),
    screen('tablet-landscape', 1080, 740),
    screen('desktop', 1440, 800, false),
  ],
});
