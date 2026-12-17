import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, runTest) => {
    // Production builds embed the public asset origin. Route test uploads to the
    // isolated fixture API so the user's running backend on 5000 is never touched.
    await page.route('http://localhost:5000/uploads/**', async route => {
      const url = new URL(route.request().url());
      url.port = '5015';
      await route.fulfill({ response: await route.fetch({ url: url.toString() }) });
    });
    await runTest(page);
  },
});
export { expect };
