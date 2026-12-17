import { test, expect } from './fixtures';
test('reference login layout and locally served Montserrat', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible({ timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByLabel('Email address')).toHaveAttribute('type', 'text');
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain('Montserrat Variable');
  expect(await page.evaluate(() => document.fonts.check('600 20px "Montserrat Variable"'))).toBe(true);
  const photo = page.locator('.login-photo');
  await expect(photo).toHaveCSS('background-image', /login-plant\.png/);
  await expect(page.locator('.login-visual')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Beyzon Foodtek Pvt. Ltd.' })).toHaveAttribute('src', '/brand/Beyzon_logo.png');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/brand/favicon.svg');
  await page.screenshot({ path: 'test-results/login-desktop.png', fullPage: true });
  await page.getByLabel('Password', { exact: true }).fill('visibility-test');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/login-mobile.png', fullPage: true });
});

test('login fits desktop, tablet, portrait and landscape viewports without scrolling or clipped controls', async ({ page }) => {
  await page.goto('/login');
  // Keep an error present to verify the layout still fits after an unsuccessful sign-in.
  await page.route('**/api/auth', route => route.fulfill({ status: 401, json: { error: 'Incorrect email or password.' } }));
  await page.getByLabel('Email address').fill('layout-test');
  await page.getByLabel('Password', { exact: true }).fill('incorrect-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('.login-form [role="alert"]')).toContainText('Incorrect email or password.');
  const viewports = [[1920,1080],[1536,1024],[1366,768],[1280,720],[1024,600],[1024,768],[768,1024],[390,844],[375,667],[360,640],[320,568],[320,480],[390,350],[844,390],[812,375],[667,375],[568,320]];
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.login-page')).toHaveCSS('height', `${height}px`);
    const size = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight, viewportWidth: innerWidth, viewportHeight: innerHeight }));
    expect(size.width, `Horizontal overflow at ${width}×${height}`).toBeLessThanOrEqual(size.viewportWidth);
    expect(size.height, `Vertical overflow at ${width}×${height}`).toBeLessThanOrEqual(size.viewportHeight);
    for (const control of [page.getByRole('img', { name: 'Beyzon Foodtek Pvt. Ltd.' }), page.getByRole('heading', { name: 'Welcome back' }), page.getByLabel('Email address'), page.getByLabel('Password', { exact: true }), page.getByRole('button', { name: 'Log in', exact: true })]) await expect(control).toBeInViewport({ ratio: 1 });
  }
});
