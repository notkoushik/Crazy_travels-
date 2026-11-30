import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

const baseURL = process.env.CT_TEST_URL || 'http://127.0.0.1:8443'
const target = new URL(baseURL)
if (target.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(target.hostname) || process.env.DATABASE_URL) {
  throw new Error('Local end-to-end tests require a loopback app URL and DATABASE_URL unset.')
}

function resolveChromiumPath(): string | undefined {
  if (process.env.CT_CHROMIUM_PATH) return process.env.CT_CHROMIUM_PATH
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ]
  return candidates.find((candidate) => existsSync(candidate))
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
    launchOptions: { executablePath: resolveChromiumPath() },
  },
})
