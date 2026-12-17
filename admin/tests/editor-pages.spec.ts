import { test, expect } from './fixtures';

test('every module opens dedicated Add/Edit/View pages, supports refresh, and returns to its original tab', async ({ page }) => {
  test.setTimeout(150000);
  await page.goto('/services/new');
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel('Email address').fill('browser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('browser-test-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible({ timeout: 15000 });
  const headers = { Origin: 'http://localhost:3101' };
  async function create(resource: string, data: Record<string, unknown>) {
    const response = await page.request.post(`/api/backend/admin/${resource}`, { headers, data });
    expect(response.status(), await response.text()).toBe(201);
    return (await response.json()).data as Record<string, string>;
  }
  const client = await create('clients', { clientName: 'Route Client', country: 'India' });
  const bannerUpload = await page.request.post('/api/backend/admin/uploads/image', { headers, multipart: { file: { name: 'service.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64') } } });
  expect(bannerUpload.status()).toBe(201);
  const service = await create('services', { serviceName: 'Route Service', bannerImage: (await bannerUpload.json()).url });
  const category = await create('productCategories', { name: 'Route Category', products: [{ name: 'Milk' }] });
  const project = await create('projects', { title: 'Route Plant', clientName: client.clientName });
  const member = await create('teamMembers', { fullName: 'Route Member', designation: 'Engineer' });
  const job = await create('jobs', { jobTitle: 'Route Job', department: 'Engineering', location: 'India', employmentType: 'Full-time', status: 'Open' });
  const blogCategory = await create('blogCategories', { categoryName: 'Route Blog Category' });
  const blog = await create('blogs', { title: 'Route Article', categoryId: blogCategory._id, authorName: 'Route Author' });
  const enquiry = await create('enquiries', { fullName: 'Route Visitor', email: 'route@example.com', mobileNumber: '9876543210', message: 'Route test' });
  const resume = await page.request.post('/api/backend/admin/uploads/resume', { headers, multipart: { file: { name: 'route-resume.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF') } } });
  expect(resume.status()).toBe(201);
  const application = await create('jobApplications', { jobId: job._id, fullName: 'Route Applicant', email: 'route-applicant@example.com', mobileNumber: '9876543210', resume: (await resume.json()).filename });
  const modules = [
    { section: 'enquiries', singular: 'Enquiry', record: enquiry, field: 'fullName', value: 'Route Visitor' },
    { section: 'projects', singular: 'Project', record: project, field: 'title', value: 'Route Plant' },
    { section: 'services', singular: 'Service', record: service, field: 'serviceName', value: 'Route Service' },
    { section: 'product-portfolio', singular: 'Product category', record: category, field: 'name', value: 'Route Category' },
    { section: 'clientele', singular: 'Client', record: client, field: 'clientName', value: 'Route Client' },
    { section: 'our-team', singular: 'Team member', record: member, field: 'fullName', value: 'Route Member' },
    { section: 'career', singular: 'Job opening', record: job, field: 'jobTitle', value: 'Route Job' },
    { section: 'career', singular: 'Application', tab: 'applications', record: application, field: 'fullName', value: 'Route Applicant' },
    { section: 'blog', singular: 'Article', record: blog, field: 'title', value: 'Route Article' },
    { section: 'blog', singular: 'Category', tab: 'categories', record: blogCategory, field: 'categoryName', value: 'Route Blog Category' },
  ];
  for (const entry of modules) {
    const suffix = entry.tab ? `?tab=${entry.tab}` : '';
    const list = `http://localhost:3101/${entry.section}${suffix}`;
    await page.goto(list);
    await page.getByRole('button', { name: `Add ${entry.singular}`, exact: true }).click();
    await expect(page).toHaveURL(`http://localhost:3101/${entry.section}/new${suffix}`);
    await expect(page.getByRole('heading', { name: `Add ${entry.singular}`, exact: true })).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page).toHaveURL(list);
    await page.getByRole('row').filter({ hasText: entry.value }).getByRole('button', { name: 'Edit record', exact: true }).click();
    await expect(page).toHaveURL(`http://localhost:3101/${entry.section}/${entry.record._id}/edit${suffix}`);
    await expect(page.getByRole('heading', { name: `Edit ${entry.singular}`, exact: true })).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.getByRole('form').locator(`[data-field="${entry.field}"] input`)).toHaveValue(entry.value);
    await page.reload();
    await expect(page.getByRole('form').locator(`[data-field="${entry.field}"] input`)).toHaveValue(entry.value);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page).toHaveURL(list);
    await page.getByRole('row').filter({ hasText: entry.value }).getByRole('button', { name: 'View record', exact: true }).click();
    await expect(page).toHaveURL(`http://localhost:3101/${entry.section}/${entry.record._id}/view${suffix}`);
    await expect(page.getByRole('heading', { name: `View ${entry.singular}`, exact: true })).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    const viewField = page.getByRole('form').locator(`[data-field="${entry.field}"] input`);
    await expect(viewField).toHaveValue(entry.value);
    await expect(viewField).toBeDisabled();
    await expect(page.getByRole('button', { name: /^(Save changes|Save Draft|Publish)$/ })).toHaveCount(0);
    await page.reload();
    await expect(viewField).toHaveValue(entry.value);
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page).toHaveURL(list);
  }
  await page.goto('/dashboard');
  await page.getByRole('row').filter({ hasText: 'Route Visitor' }).click();
  await expect(page).toHaveURL(`http://localhost:3101/enquiries/${enquiry._id}/view`);
  await expect(page.getByRole('heading', { name: 'View Enquiry', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Admin Dashboard', exact: true })).toBeVisible();
  await page.getByRole('button').filter({ hasText: 'Route Job' }).click();
  await expect(page).toHaveURL(`http://localhost:3101/career/${job._id}/view`);
  await expect(page.getByRole('heading', { name: 'View Job opening', exact: true })).toBeVisible();
  await page.goto(`/enquiries/${enquiry._id}/edit`);
  await page.getByRole('form').locator('[data-field="fullName"] input').fill('Route Visitor Updated');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page).toHaveURL(/\/enquiries\?saved=/);
  await expect(page.getByRole('cell', { name: 'Route Visitor Updated', exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Changes saved.' })).toBeVisible();
  await page.getByRole('row').filter({ hasText: 'Route Visitor Updated' }).getByRole('button', { name: 'View record', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'View Enquiry', exact: true })).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.goto('/services/000000000000000000000000/edit');
  await expect(page.getByRole('alert').filter({ hasText: 'Record not found.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save changes', exact: true })).toHaveCount(0);
  await page.goto('/services/000000000000000000000000/view');
  await expect(page.getByRole('alert').filter({ hasText: 'Record not found.' })).toBeVisible();
  await expect(page.getByRole('form')).toHaveCount(0);
});
