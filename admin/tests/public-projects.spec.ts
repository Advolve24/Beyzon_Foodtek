import { readFile } from 'node:fs/promises';
import { test, expect } from './fixtures';

test('reference project pages use published admin data, filters, pagination and responsive carousels', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/login');
  await page.getByLabel('Email address').fill('browser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('browser-test-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Admin Dashboard', exact: true })).toBeVisible();
  const adminFont = await page.locator('body').evaluate(node => ({ family: getComputedStyle(node).fontFamily, size: getComputedStyle(node).fontSize }));
  const adminTitle = await page.getByRole('heading', { name: 'Admin Dashboard', exact: true }).evaluate(node => ({ size: getComputedStyle(node).fontSize, weight: getComputedStyle(node).fontWeight }));
  const headers = { Origin: 'http://localhost:3101' };
  const upload = await page.request.post('/api/backend/admin/uploads/image', { headers, multipart: { file: { name: 'plant.png', mimeType: 'image/png', buffer: await readFile('../admin/public/images/login-plant.png') } } });
  expect(upload.status()).toBe(201);
  const image = (await upload.json()).url;
  async function create(resource: string, data: Record<string, unknown>) {
    const response = await page.request.post(`/api/backend/admin/${resource}`, { headers, data });
    expect(response.status(), await response.text()).toBe(201);
    return (await response.json()).data;
  }
  const productNames = ['Noodles', 'Soups', 'Smoothies', 'Dressings', 'Dips', 'Salads', 'Guacamole', 'Fresh-cut fruits & vegetables', 'Berries', 'Chilled paste', 'Sauces'];
  const category = await create('productCategories', { name: 'Reference Fresh Foods', thumbnailImage: image, isPublished: true, products: productNames.map(name => ({ name, image })) });
  const otherCategory = await create('productCategories', { name: 'Reference Dairy', thumbnailImage: image, isPublished: true });
  const hiddenCategory = await create('productCategories', { name: 'Reference Unpublished Category' });
  const project = await create('projects', {
    title: 'Fresh Fruits, Vegetables & Salads', clientName: 'Reference Foods Private Limited', brandName: 'Reference Brand', clientLogo: image, location: 'Pune', productCategoryTitle: 'Multi-Category Food Processing', productCategories: [category._id], productsHandled: productNames,
    projectScope: ['Product formulation and recipe standardisation', 'Process development, optimisation and validation', 'Cooking and filling process evaluation', 'Laboratory testing and shelf-life studies', 'Packaging equipment selection', 'Food safety procedures'],
    additionalInformation: [{ label: 'Capacity', value: '60 MT/day' }, { label: 'Production Growth', value: 'Doubled in 3 years' }], thumbnailImage: image, galleryImages: Array(5).fill(image), isFeatured: true, isPublished: true,
  });
  const related = await create('projects', { title: 'Reference Fresh Food Expansion', clientName: 'Other Client', productCategories: [category._id], projectScope: ['Commissioning'], thumbnailImage: image, isPublished: true });
  for (let index = 0; index < 11; index++) await create('projects', { title: `Reference Dairy Plant ${index + 1}`, clientName: 'Reference Dairy Client', productCategories: [otherCategory._id], projectScope: ['Processing and packing'], thumbnailImage: image, isPublished: true });
  const draft = await create('projects', { title: 'Reference Hidden Draft', clientName: 'Private Client' });
  await page.goto('http://localhost:3100/projects');
  await expect(page.getByRole('heading', { name: 'Impact in action.', exact: true })).toBeVisible();
  await expect(page.locator('.project-site')).toHaveCSS('font-family', adminFont.family);
  await expect(page.locator('.project-site')).toHaveCSS('font-size', adminFont.size);
  await expect(page.getByRole('heading', { name: 'Impact in action.', exact: true })).toHaveCSS('font-size', adminTitle.size);
  await expect(page.locator('.projects-masonry .project-card')).toHaveCount(12);
  await expect(page.getByRole('link', { name: 'Next project page' })).toBeVisible();
  await expect(page.getByRole('link', { name: hiddenCategory.name, exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: draft.title, exact: true })).toHaveCount(0);
  await expect(page.locator('.project-header .project-brand img')).toHaveAttribute('src', '/brand/Beyzon_logo.png');
  await expect(page.locator('.project-footer .project-brand img')).toHaveAttribute('src', '/brand/Beyzon_logo.png');
  await page.screenshot({ path: 'test-results/projects-listing-desktop.png', fullPage: true, animations: 'disabled' });
  await page.getByRole('link', { name: 'Reference Fresh Foods', exact: true }).click();
  await expect(page.locator('.projects-masonry .project-card')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: project.title, exact: true })).toBeVisible();
  await page.getByRole('heading', { name: project.title, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/projects/${project.slug}$`));
  await expect(page.getByRole('heading', { name: project.title, exact: true, level: 1 })).toBeVisible();
  await expect(page.getByText('Reference Foods Private Limited', { exact: false })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Products handled.', exact: true })).toBeVisible();
  await expect(page.locator('.project-product')).toHaveCount(11);
  await expect(page.locator('.project-product img').first()).toBeVisible();
  await expect(page.getByText('60 MT/day', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next products', exact: true }).click();
  await expect.poll(() => page.locator('.project-carousel-products .project-carousel-rail').evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Next gallery', exact: true }).click();
  await expect.poll(() => page.locator('.project-carousel-gallery .project-carousel-rail').evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  await page.screenshot({ path: 'test-results/project-detail-desktop.png', fullPage: true, animations: 'disabled' });
  await page.reload();
  await expect(page.getByText('Doubled in 3 years', { exact: true })).toBeVisible();
  const updated = await page.request.patch(`http://localhost:3101/api/backend/admin/projects/${project._id}`, { headers, data: { location: 'Nashik' } });
  expect(updated.status()).toBe(200);
  await page.reload();
  await expect(page.getByText('Nashik', { exact: true })).toBeVisible();
  await expect(page.locator('.project-detail-intro h1')).toHaveCSS('font-weight', adminTitle.weight);
  async function expectLayout(width: number, height: number) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.project-detail-intro h1')).toHaveCSS('font-size', width <= 800 ? '27px' : adminTitle.size);
    await expect(page.getByRole('heading', { name: 'Project scope.', exact: true })).toHaveCSS('font-size', '20px');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `No page overflow at ${width} × ${height}`).toBe(true);
    const overflowing = await page.evaluate(() => [...document.querySelectorAll('.project-detail-intro h1, .project-client-meta > span, .project-information dt, .project-information dd, .project-scope-columns li, .project-product h3, .project-enquiry input, .project-enquiry textarea')].filter(node => {
      const rect = node.getBoundingClientRect();
      // Horizontally scrolling product cards are intentionally outside the viewport.
      const inRail = Boolean(node.closest('.project-carousel-rail'));
      return (!inRail && (rect.left < -1 || rect.right > innerWidth + 1)) || node.scrollWidth > node.clientWidth + 1;
    }).map(node => node.tagName + ': ' + node.textContent?.slice(0, 60)));
    expect(overflowing, `Text and form fields fit at ${width} × ${height}`).toEqual([]);
  }
  await page.locator('.project-enquiry summary').click();
  for (const [width, height] of [[320, 568], [375, 667], [390, 844], [600, 960], [768, 1024], [820, 1180], [844, 390], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]]) await expectLayout(width, height);
  await page.locator('.project-enquiry summary').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await page.getByRole('button', { name: 'Close menu', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/project-detail-mobile.png', fullPage: true, animations: 'disabled' });
  const longWord = 'FoodProcessing'.repeat(10);
  const longContent = await page.request.patch(`http://localhost:3101/api/backend/admin/projects/${project._id}`, { headers, data: { title: longWord, clientName: longWord, location: longWord, projectScope: [longWord], productsHandled: [...productNames, longWord], additionalInformation: [{ label: longWord, value: longWord.repeat(3) }] } });
  expect(longContent.status()).toBe(200);
  await page.reload();
  await page.locator('.project-enquiry summary').click();
  for (const [width, height] of [[320, 568], [600, 960], [768, 1024], [1920, 1080]]) await expectLayout(width, height);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`http://localhost:3100/projects?category=${otherCategory._id}`);
  await expect(page.locator('.projects-masonry .project-card')).toHaveCount(11);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/projects-listing-mobile.png', fullPage: true, animations: 'disabled' });
  const detail = await page.request.get(`http://localhost:5015/api/public/projects/${project.slug}`);
  expect((await detail.json()).data.relatedProjects.map((row: { _id: string }) => row._id)).toContain(related._id);
  await page.goto('http://localhost:3100/contact');
  await expect(page.locator('body')).toHaveCSS('font-family', adminFont.family);
  await expect(page.locator('body')).toHaveCSS('font-size', adminFont.size);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-size', '27px');
  await page.goto(`http://localhost:3100/projects/${draft.slug}`);
  await expect(page.getByRole('heading', { name: draft.title, exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
