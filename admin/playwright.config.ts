import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests', timeout: 60000, workers: 1, fullyParallel: false, globalTeardown: './tests/teardown.ts',
  use: { baseURL: 'http://localhost:3101', browserName: 'chromium', channel: 'msedge', headless: true, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: [
    { command: 'node ../backend/tests/browser-server.js', url: 'http://127.0.0.1:5015/api/__test_ready', reuseExistingServer: false, timeout: 120000 },
  ],
});
