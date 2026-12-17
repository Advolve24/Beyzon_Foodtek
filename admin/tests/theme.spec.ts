import { test, expect } from './fixtures';

test('admin theme persists across pages, tabs, forms and refreshes', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/login');
  await page.getByLabel('Email address').fill('browser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('browser-test-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  const toggle = page.getByRole('switch');
  await expect(toggle).toHaveAccessibleName('Switch to light theme');
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(page.locator('.admin-app')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('.sidebar')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.screenshot({ path: 'test-results/theme-light-desktop.png', fullPage: true });

  for (const route of ['enquiries', 'projects', 'services', 'product-portfolio', 'clientele', 'our-team', 'career', 'career?tab=applications', 'blog', 'blog?tab=categories', 'settings']) {
    await page.goto(`/${route}`);
    await expect(toggle).toBeChecked();
    await expect(page.locator('.panel').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  }
  await page.goto('/blog/new?tab=categories');
  const field = page.getByRole('form').getByLabel('Category name', { exact: false });
  await field.fill('Theme draft');
  await expect(field).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(field).toHaveValue('Theme draft');
  await toggle.click();
  await expect(field).toHaveValue('Theme draft');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page).toHaveURL(/\/blog\?tab=categories$/);
  await page.reload();
  await expect(toggle).toBeChecked();

  const response = await page.request.post('/api/backend/admin/clients', {
    headers: { Origin: 'http://localhost:3101' }, data: { clientName: 'Theme Client', country: 'India' },
  });
  expect(response.status()).toBe(201);
  const { data: client } = await response.json();
  await page.goto(`/clientele/${client._id}/edit`);
  await expect(page.getByRole('form').getByLabel('Client name', { exact: false })).toHaveValue('Theme Client');
  await expect(page.locator('.record-page')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('row').filter({ hasText: 'Theme Client' }).getByRole('button', { name: 'View record', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'View Client', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'View Client', exact: true })).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(toggle).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/theme-light-mobile.png', fullPage: true, animations: 'disabled' });
  await toggle.click();
  await page.reload();
  await expect(toggle).not.toBeChecked();
  expect(errors).toEqual([]);
});
