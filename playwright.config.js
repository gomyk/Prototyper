import { defineConfig } from '@playwright/test';

const port = process.env.PROTOTYPER_TEST_PORT ?? '4174';
const baseURL = 'http://127.0.0.1:' + port;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 35000,
  expect: { timeout: 6000 },
  outputDir: './test-results/' + (process.env.PROTOTYPER_TEST_CHANNEL ?? 'chrome'),
  use: {
    baseURL,
    ...process.env.PROTOTYPER_BROWSER_PATH
      ? {launchOptions:{executablePath:process.env.PROTOTYPER_BROWSER_PATH}}
      : {channel:process.env.PROTOTYPER_TEST_CHANNEL ?? 'chrome'},
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node server.mjs',
    env: { PROTOTYPER_PORT: port },
    url: baseURL,
    reuseExistingServer: false,
  },
});
