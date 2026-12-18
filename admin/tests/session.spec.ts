import { test, expect } from './fixtures';

test('active admin sessions renew, survive temporary renewal failures, and still log out explicitly', async ({ page }) => {
  test.setTimeout(120000);
  await page.clock.install();
  await page.goto('/login');
  await page.getByLabel('Email address').fill('browser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('browser-test-password');
  const initialRenewal = page.waitForResponse(response => response.url().endsWith('/api/auth/refresh'));
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Admin Dashboard', exact: true })).toBeVisible();
  expect((await initialRenewal).status()).toBe(200);

  let renewals = 0;
  page.on('request', request => { if (request.url().endsWith('/api/auth/refresh')) renewals++; });
  await page.clock.runFor(6 * 60 * 1000);
  expect(renewals).toBe(0); // Idle pages must not keep renewing indefinitely.
  const renewed = page.waitForResponse(response => response.url().endsWith('/api/auth/refresh'));
  await page.getByRole('heading', { name: 'Admin Dashboard', exact: true }).click();
  expect((await renewed).status()).toBe(200);

  await page.route('**/api/auth/refresh', route => route.fulfill({ status: 503, json: { error: 'Temporarily unavailable.' } }));
  await page.clock.runFor(6 * 60 * 1000);
  const failed = page.waitForResponse(response => response.url().endsWith('/api/auth/refresh'));
  await page.getByRole('heading', { name: 'Admin Dashboard', exact: true }).click();
  expect((await failed).status()).toBe(503);
  await expect(page).toHaveURL(/\/dashboard$/);
  expect((await page.context().cookies()).some(cookie => cookie.name === 'beyzon_admin_session')).toBe(true);

  await page.unroute('**/api/auth/refresh');
  const recovered = page.waitForResponse(response => response.url().endsWith('/api/auth/refresh'));
  await page.clock.runFor(60000);
  expect((await recovered).status()).toBe(200);
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole('button', { name: /log ?out|sign out/i }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  expect((await page.context().cookies()).some(cookie => cookie.name === 'beyzon_admin_session')).toBe(false);
});

test('session renewal requires a same-origin request and an existing session', async ({ page }) => {
  expect((await page.request.post('/api/auth/refresh')).status()).toBe(403);
  expect((await page.request.post('/api/auth/refresh', { headers: { Origin: 'http://localhost:3101' } })).status()).toBe(401);
});
