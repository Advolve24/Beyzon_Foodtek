import { test, expect } from './fixtures';
import sectionTypes from '../../shared/service-sections.json';

const origin = { Origin: 'http://localhost:3101' };
const image = { name: 'service.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64') };
test('service builder saves, duplicates, reorders, hides and renders newly created services', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/login');
  await page.getByLabel('Email address').fill('browser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('browser-test-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Admin Dashboard', exact: true })).toBeVisible();
  await page.goto('/services/new');
  await page.getByLabel('Service name', { exact: false }).fill('Dynamic Service QA');
  await expect(page.getByLabel('Slug (generated if empty)')).toHaveValue('dynamic-service-qa');
  await page.getByLabel('Banner heading', { exact: true }).fill('Engineering every possibility.');
  await page.getByLabel('Slug (generated if empty)').fill('dynamic-service-custom');
  await page.getByLabel('Subtitle', { exact: true }).fill('Client content preserved across every layout.');
  await page.locator('[data-field="bannerImage"] input[type=file]').setInputFiles(image);
  await expect(page.locator('[data-field="bannerImage"] img')).toBeVisible();
  await page.locator('[data-field="status"] select').selectOption('Published');
  await page.getByLabel('Meta title', { exact: true }).fill('Dynamic Service SEO');
  await page.getByLabel('Meta description', { exact: true }).fill('Complete dynamic service description.');
  await page.getByLabel('Primary SEO Keyword').fill('Engineering QA');
  await page.getByLabel('Secondary Keywords').fill('Dynamic, Food design');
  await page.getByRole('button', { name: 'Add section', exact: true }).click();
  const scope = page.locator('[data-service-section="serviceScope"]').first();
  await scope.getByLabel('Heading', { exact: true }).fill('Full service scope');
  await scope.getByLabel('Layout style').selectOption('interactiveIndex');
  await scope.getByRole('button', { name: 'Add scope item', exact: true }).click();
  await scope.getByLabel('Title', { exact: true }).fill('Design and commissioning');
  await scope.getByLabel('Description', { exact: true }).last().fill('Complete client scope '.repeat(80));
  await scope.locator(':scope > .repeat-heading').getByRole('button', { name: 'Duplicate', exact: true }).click();
  const duplicate = page.locator('[data-service-section="serviceScope"]').nth(1);
  await duplicate.getByLabel('Heading', { exact: true }).fill('Hidden duplicated section');
  await duplicate.getByRole('checkbox', { name: 'Visible on website' }).uncheck();
  await duplicate.locator(':scope > .repeat-heading').getByRole('button', { name: 'Move up', exact: true }).click();
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Dynamic Service QA' })).toBeVisible();
  const saved = await page.request.get('/api/backend/admin/services?search=Dynamic%20Service%20QA');
  const record = (await saved.json()).data[0];
  expect(record.sections).toHaveLength(2);
  expect(record.sections[0].visible).toBe(false);
  expect(record.sections[0].id).not.toBe(record.sections[1].id);
  await page.goto('http://localhost:3100/services/dynamic-service-custom');
  await expect(page.locator('h1')).toHaveText('Engineering every possibility.');
  await expect(page).toHaveTitle('Dynamic Service SEO | Beyzon Foodtek');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Complete dynamic service description.');
  await expect(page.locator('meta[name="keywords"]')).toHaveAttribute('content', /Engineering QA/);
  await expect(page.getByRole('heading', { name: 'Hidden duplicated section' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Full service scope' })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Design and commissioning/ })).toHaveCount(1);
  await page.locator('.svc-hero .site-button').click();
  await page.getByLabel('Full name', { exact: true }).fill('Service QA Visitor');
  await page.getByLabel('Email address', { exact: true }).fill('service@example.com');
  await page.getByLabel('Mobile number', { exact: true }).fill('9876543210');
  await page.getByLabel('Message', { exact: true }).fill('Please discuss this service.');
  await page.getByRole('button', { name: /Send enquiry/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Thank you for reaching out.' })).toBeVisible();

  await page.goto('http://localhost:3101/services');
  const banner = record.bannerImage;
  const create = async (resource: string, data: object) => {
    const response = await page.request.post(`/api/backend/admin/${resource}`, { headers: origin, data });
    expect(response.status(), await response.text()).toBe(201); return (await response.json()).data;
  };
  const portfolio = await create('productCategories', { name: 'Service QA Portfolio', thumbnailImage: banner, isPublished: true });
  const supporting = await create('services', { serviceName: 'Service QA Supporting', bannerImage: banner, status: 'Published' });
  const item = (index: number) => ({ title: `Category ${index + 1}`, description: 'Unabridged content '.repeat(index === 0 ? 160 : 3), bulletPoints: Array.from({ length: index + 1 }, (_, i) => `Technical bullet ${i + 1}`) });
  const scopeItem = (index: number) => ({ title: item(index).title, description: item(index).description });
  const sections = Object.entries(sectionTypes).flatMap(([type, config]) => config.layouts.map(layout => ({
    id: crypto.randomUUID(), type, layout, heading: `Layout ${layout}`, description: '<p>Complete section copy, including <strong>rich formatting</strong>.</p>',
    ...(type === 'serviceScope' ? { items: Array.from({ length: 9 }, (_, i) => ({ ...scopeItem(i), ...(i === 1 ? { image: banner } : {}) })) } : {}),
    ...(type === 'contentList' ? { bulletPoints: Array.from({ length: 13 }, (_, i) => `Specification ${i + 1}`) } : {}),
    ...(type === 'integratedApproach' && layout === 'imageReveal' ? { image: banner } : {}),
    ...(type === 'categorisedContent' ? { categories: [item(0), item(1), item(2)] } : {}),
    ...(type === 'processJourney' ? { steps: [scopeItem(0), scopeItem(1), scopeItem(2), scopeItem(3)] } : {}),
    ...(type === 'supportingServices' ? { relatedServices: [supporting._id] } : {}),
    ...(type === 'productPortfolio' ? { portfolioItems: [{ portfolio: portfolio._id, descriptionOverride: '<p>Custom portfolio copy</p>' }] } : {}),
  })));
  const dynamic = await create('services', { serviceName: 'Every Dynamic Layout', bannerHeading: 'Built entirely from data.', bannerImage: banner, sections, status: 'Published' });
  for (const reduced of [false, true]) {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await page.goto(`http://localhost:3100/services/${dynamic.slug}`);
    await expect(page.locator('[data-section-layout]')).toHaveCount(sections.length);
    for (const section of sections) await expect(page.locator(`[data-section-layout="${section.layout}"]`)).toHaveCount(1);
    const flip = page.locator('[data-section-layout="fullscreenCardReveal"]');
    await flip.getByRole('button', { name: /Expand Category 2/ }).click();
    await expect(flip.locator('.is-expanded')).toHaveCount(1);
    await flip.getByRole('button', { name: /Collapse Category 2/ }).click();
    await expect(flip.locator('.is-expanded')).toHaveCount(0);
    const index = page.locator('[data-section-layout="interactiveIndex"]');
    await index.getByRole('tab').first().focus(); await page.keyboard.press('ArrowDown');
    await expect(index.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.home-portfolio-row')).toHaveCount(3);
    await expect(page.getByRole('link', { name: /Service QA Supporting/ })).toHaveAttribute('href', `/services/${supporting.slug}`);
    await page.evaluate(() => document.documentElement.dataset.theme = 'dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.setViewportSize({ width: 1280, height: 900 });
  }
  await page.goto('http://localhost:3100/services/dynamic-service-custom');
  await page.screenshot({ path: 'test-results/service-desktop.png' });
  await page.locator('[data-section-layout="interactiveIndex"]').screenshot({ path: 'test-results/service-interactive-index.png' });
  await expect(page.locator('[data-section-layout]')).toHaveCount(1);
  expect(errors).toEqual([]);
});
