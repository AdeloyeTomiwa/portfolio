import { defineConfig, devices } from '@playwright/test'

// Accessibility checks against the production build (`npm run build` first; this serves dist/).
// Uses the installed Chrome, so no Playwright browser download is needed. The API must be
// running (localhost:8000 by default; set API_URL to change it).
const PORT = Number(process.env.A11Y_PORT ?? 4180)

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  fullyParallel: true,
  workers: 4,
  // One retry in CI: a test that only passes on retry is reported as flaky, not hidden.
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Reveal-on-scroll and count-up animations would otherwise be caught mid-fade by the
    // colour-contrast rule.
    reducedMotion: 'reduce',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: {
    command: 'node scripts/serve-dist.mjs',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    env: { PORT: String(PORT) },
  },
})
