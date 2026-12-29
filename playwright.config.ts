import { defineConfig } from '@playwright/test'

const PORT = 3100
/** A second server whose database address is dead, to test what people see when it is unreachable. */
export const BROKEN_ORIGIN = 'http://localhost:3101'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  workers: 4,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  globalTeardown: './tests/e2e/cleanup.ts',
  use: { baseURL: `http://localhost:${PORT}`, channel: 'msedge', trace: 'retain-on-failure' },
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    { command: `npx next start -H 127.0.0.1 -p ${PORT}`, url: `http://127.0.0.1:${PORT}/giay-phep`, reuseExistingServer: false },
    {
      command: 'npx next start -H 127.0.0.1 -p 3101',
      url: 'http://127.0.0.1:3101/giay-phep',
      reuseExistingServer: false,
      env: { SUPABASE_URL: 'http://127.0.0.1:9' },
    },
  ],
})
