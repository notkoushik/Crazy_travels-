import { defineConfig } from '@playwright/test'

const baseURL = process.env.CT_TEST_URL || 'http://127.0.0.1:8443'
const target = new URL(baseURL)
if (target.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(target.hostname) || process.env.DATABASE_URL) {
  throw new Error('Local end-to-end tests require a loopback app URL and DATABASE_URL unset.')
}

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 40_000,
  expect: { timeout: 8_000 },
  reporter: 'list',
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    actionTimeout: 8_000,
    launchOptions: { executablePath: process.env.CT_CHROMIUM_PATH },
  },
})
