import { defineConfig } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const port = Number(process.env.LND_TEST_PORT || 4174);
const baseURL = `http://127.0.0.1:${port}`;
const artifactDir = process.env.LND_TEST_ARTIFACTS || 'artifacts/tablet-ux';
mkdirSync(artifactDir, { recursive: true });

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  expect: { timeout: 5000 },
  outputDir: `${artifactDir}/playwright-output`,
  reporter: [
    ['list'],
    ['json', { outputFile: `${artifactDir}/playwright-results.json` }]
  ],
  use: {
    baseURL,
    browserName: 'chromium',
    headless: true,
    viewport: { width: 1280, height: 800 },
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    serviceWorkers: 'allow'
  },
  webServer: {
    command: `python3 -m http.server ${port} --bind 127.0.0.1`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 15000
  }
});
