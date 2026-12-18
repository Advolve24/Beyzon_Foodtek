import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const database = `beyzon_test_${randomUUID().replaceAll('-', '')}`;
const temp = await mkdtemp(path.join(os.tmpdir(), 'beyzon-test-'));
process.env.JWT_SECRET = randomUUID() + randomUUID();
process.env.UPLOAD_DIR = path.join(temp, 'images');
process.env.PRIVATE_UPLOAD_DIR = path.join(temp, 'resumes');
const { app } = await import('../src/app.js');
const { models } = await import('../src/models/index.js');
let server, base, token;
const created = {};
async function request(url, method = 'GET', body, authenticated = true) {
  const headers = {};
  if (authenticated && token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + url, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  const result = response.status === 204 ? null : response.headers.get('content-type')?.includes('json') ? await response.json() : await response.text();
  return { status: response.status, result, headers: response.headers };
}
async function create(resource, body) {
  const result = await request(`/api/admin/${resource}`, 'POST', body);
  assert.equal(result.status, 201, JSON.stringify(result.result)); created[resource] = result.result.data; return result.result.data;
}
before(async () => {
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', { dbName: database, serverSelectionTimeoutMS: 5000 });
  await Promise.all(Object.values(models).map(model => model.init()));
  await models.admins.create({ fullName: 'Test Administrator', email: 'test@example.com', passwordHash: await bcrypt.hash('test-password-1234', 12) });
  server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (mongoose.connection.readyState === 1) { assert.match(mongoose.connection.name, /^beyzon_test_[a-f0-9]{32}$/); await mongoose.connection.dropDatabase(); }
  await mongoose.disconnect();
  assert.ok(temp.startsWith(path.join(os.tmpdir(), 'beyzon-test-')));
  await rm(temp, { recursive: true, force: true });
});
test('full authenticated CRUD, public visibility, references, uploads, counts and privacy', async t => {
  await t.test('authentication and protected endpoints', async () => {
    assert.equal((await request('/api/admin/dashboard', 'GET', null, false)).status, 401);
    assert.equal((await request('/api/auth/login', 'POST', { email: 'test@example.com', password: 'incorrect' }, false)).status, 401);
    const login = await request('/api/auth/login', 'POST', { email: 'test@example.com', password: 'test-password-1234' }, false);
    assert.equal(login.status, 200); token = login.result.token;
    assert.equal((await request('/api/auth/me')).result.admin.email, 'test@example.com');
    const renewed = await request('/api/auth/refresh', 'POST');
    assert.equal(renewed.status, 200);
    assert.equal(typeof renewed.result.token, 'string');
    token = renewed.result.token;
    assert.equal((await request('/api/auth/me')).status, 200);
    await models.admins.create({ fullName: 'Username Administrator', email: 'beyzonfoodtek', passwordHash: await bcrypt.hash('username-login-test', 12) });
    const usernameLogin = await request('/api/auth/login', 'POST', { email: ' BEYZONFOODTEK ', password: 'username-login-test' }, false);
    assert.equal(usernameLogin.status, 200); assert.equal(usernameLogin.result.admin.email, 'beyzonfoodtek');
    assert.equal((await request('/api/public/admins', 'GET', null, false)).status, 404);
    assert.equal((await request('/api/admin/settings')).status, 404);
  });
  let image, resume;
  await t.test('decode images and reject spoofed image, SVG and invalid PDF uploads', async () => {
    const body = new FormData(); body.append('file', new Blob([await sharp({ create: { width: 5, height: 5, channels: 3, background: '#ff8800' } }).png().toBuffer()], { type: 'image/png' }), 'test.png');
    const result = await request('/api/admin/uploads/image', 'POST', body); assert.equal(result.status, 201); image = result.result.url;
    assert.equal((await request(image, 'GET', null, false)).status, 200);
    for (const [type, value] of [['image/png', 'fake image'], ['image/svg+xml', '<svg onload="alert(1)"/>']]) { const bad = new FormData(); bad.append('file', new Blob([value], { type }), 'bad.png'); assert.equal((await request('/api/admin/uploads/image', 'POST', bad)).status, 400); }
    const badPdf = new FormData(); badPdf.append('file', new Blob(['fake'], { type: 'application/pdf' }), 'bad.pdf'); assert.equal((await request('/api/public/uploads/resume', 'POST', badPdf, false)).status, 400);
    const pdf = new FormData(); pdf.append('file', new Blob(['%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF'], { type: 'application/pdf' }), 'resume.pdf');
    const resultPdf = await request('/api/public/uploads/resume', 'POST', pdf, false); assert.equal(resultPdf.status, 201); resume = resultPdf.result.filename;
    assert.equal((await request('/uploads/' + resume, 'GET', null, false)).status, 404);
  });
  await t.test('create every module with strict finalized schema', async () => {
    const client = await create('clients', { clientName: 'Test Client', cities: ['Kochi', 'Pune'], country: 'India', clientLogo: image, status: 'Ongoing', isVisible: true });
    const service = await create('services', { serviceName: 'Processing Design', bannerImage: image, thumbnailImage: image, status: 'Published', introduction: '<p>Hello</p><script>alert(1)</script>', sections: [{ type: 'scope', heading: 'Scope', items: [{ title: 'Design', description: 'A scope item', icon: 'Layers' }] }, { type: 'approach', heading: 'Hidden', hidden: true }] });
    const category = await create('productCategories', { name: 'Dairy', isPublished: true, thumbnailImage: image, products: [{ name: 'Milk' }, { name: 'Cheese', image }] });
    assert.equal(category.products.length, 2); assert.equal(service.introduction, '<p>Hello</p>');
    const project = await create('projects', { title: 'Dairy Plant', clientName: client.clientName, thumbnailImage: image, productCategories: [category._id], projectScope: ['Design and commissioning'], isPublished: true, isFeatured: true });
    assert.equal(project.clientName, 'Test Client');
    await create('teamMembers', { fullName: 'Founder', designation: 'Director', memberType: 'founding_member', experience: '25 years', status: 'Active' });
    assert.equal((await request('/api/admin/teamMembers', 'POST', { fullName: 'Invalid', designation: 'Director', displayOrder: 1 })).status, 400);
    const job = await create('jobs', { jobTitle: 'Engineer', department: 'Engineering', location: 'Kochi', employmentType: 'Full-time', status: 'Open' });
    const blogCategory = await create('blogCategories', { categoryName: 'Industry', status: 'Active' });
    await create('blogs', { title: 'Food Processing', categoryId: blogCategory._id, authorName: 'Editor', content: '<p>Safe <b>content</b></p><img src=x onerror=alert(1)>', status: 'Published', publishDate: '2020-01-01' });
    const enquiry = await create('enquiries', { fullName: 'Customer', companyName: 'Example Foods', email: 'customer@example.com', mobileNumber: '+91 9876543210', enquiryType: 'Project', referenceId: project._id, message: 'Hello' }); assert.match(enquiry.enquiryId, /^EQ-/);
    const application = await create('jobApplications', { jobId: job._id, fullName: 'Applicant', email: 'applicant@example.com', mobileNumber: '9876543210', experience: '5 years', resume });
    assert.match(application.applicationId, /^APP-/); assert.equal(application.resume, undefined);
  });
  await t.test('service SEO keywords persist through edits and both public endpoints', async () => {
    const service = created.services;
    const keywords = { primarySeoKeyword: 'Food processing design', secondaryKeywords: ['Plant design', 'Food consultancy'] };
    const saved = await request(`/api/admin/services/${service._id}`, 'PATCH', keywords);
    assert.equal(saved.status, 200);
    for (const url of [`/api/admin/services/${service._id}`, `/api/public/services/${service.slug}`]) {
      const result = await request(url);
      assert.equal(result.status, 200);
      assert.equal(result.result.data.primarySeoKeyword, keywords.primarySeoKeyword);
      assert.deepEqual(result.result.data.secondaryKeywords, keywords.secondaryKeywords);
      assert.equal(result.result.data.serviceName, service.serviceName);
    }
    const listing = await request('/api/public/services');
    const listed = listing.result.data.find(row => row._id === service._id);
    assert.equal(listed.primarySeoKeyword, keywords.primarySeoKeyword);
    assert.deepEqual(listed.secondaryKeywords, keywords.secondaryKeywords);
    const cleared = await request(`/api/admin/services/${service._id}`, 'PATCH', { primarySeoKeyword: '', secondaryKeywords: [] });
    assert.equal(cleared.status, 200);
    assert.equal(cleared.result.data.primarySeoKeyword, '');
    assert.deepEqual(cleared.result.data.secondaryKeywords, []);
  });
  await t.test('pagination, search, status filters, CSV, details and unique slugs', async () => {
    const list = await request('/api/admin/enquiries?search=Example&status=New&enquiryType=Project&limit=1'); assert.equal(list.result.pagination.total, 1);
    assert.equal((await request('/api/admin/enquiries?search=nonexistent')).result.pagination.total, 0);
    assert.equal((await request(`/api/admin/projects/${created.projects._id}`)).result.data.title, 'Dairy Plant');
    const second = await create('services', { serviceName: 'Processing Design', bannerImage: image, status: 'Draft' }); assert.equal(second.slug, 'processing-design-2');
    assert.equal((await request('/api/admin/enquiries/export')).headers.get('content-type'), 'text/csv; charset=utf-8');
    const exported = await request('/api/admin/enquiries/export?search=Example&status=New&enquiryType=Project'); assert.equal(exported.status, 200); assert.ok(exported.result.includes('Example Foods'));
    const emptyExport = await request('/api/admin/enquiries/export?search=nonexistent'); assert.equal(emptyExport.status, 200); assert.ok(!emptyExport.result.includes('Example Foods'));
    assert.equal((await request('/api/admin/projects', 'POST', { title: 'Bad reference', clientName: 'Test', productCategories: [new mongoose.Types.ObjectId().toString()] })).status, 400);
    assert.equal((await request('/api/admin/projects/invalid-id')).status, 400);
    assert.equal((await request('/api/admin/enquiries', 'POST', { fullName: 'Invalid', email: 'bad', mobileNumber: '123', message: 'x' })).status, 400);
  });
  await t.test('all list/detail/update APIs and database-calculated counts', async () => {
    for (const [resource, record] of Object.entries(created)) {
      assert.equal((await request(`/api/admin/${resource}`)).status, 200);
      assert.equal((await request(`/api/admin/${resource}/${record._id}`)).status, 200);
      const status = resource === 'enquiries' ? 'Contacted' : resource === 'jobApplications' ? 'Shortlisted' : record.status;
      assert.equal((await request(`/api/admin/${resource}/${record._id}`, 'PATCH', ['projects', 'productCategories'].includes(resource) ? { isPublished: true } : { status })).status, 200);
    }
    const counts = (await request('/api/admin/dashboard')).result.counts;
    assert.equal(counts.enquiries, 1); assert.equal(counts.newEnquiries, 0); assert.equal(counts.productsHandled, 2); assert.equal(counts.jobApplications, 1); assert.equal(counts.publishedBlogs, 1);
    const jobs = (await request('/api/admin/jobs')).result.data; assert.equal(jobs[0].applicantCount, 1);
    const category = await request(`/api/admin/productCategories/${created.productCategories._id}`, 'PATCH', { products: [{ name: 'Milk' }] }); assert.equal(category.result.data.products.length, 1);
  });
  await t.test('public data hides drafts, hidden sections, private records and future articles', async () => {
    const services = (await request('/api/public/services', 'GET', null, false)).result.data; assert.equal(services.length, 1); assert.equal(services[0].sections.length, 1);
    assert.equal((await request('/api/public/services/processing-design-2', 'GET', null, false)).status, 404);
    const blogs = (await request('/api/public/blogs', 'GET', null, false)).result.data; assert.equal(blogs.length, 1); assert.ok(!blogs[0].content.includes('onerror'));
    await request(`/api/admin/blogs/${created.blogs._id}`, 'PATCH', { publishDate: '2099-01-01' });
    assert.equal((await request('/api/public/blogs', 'GET', null, false)).result.data.length, 0);
    await request(`/api/admin/clients/${created.clients._id}`, 'PATCH', { isVisible: false });
    assert.equal((await request('/api/public/clients', 'GET', null, false)).result.data.length, 0);
    assert.equal((await request('/api/public/jobApplications', 'GET', null, false)).status, 404);
    assert.equal((await request(`/api/admin/jobApplications/${created.jobApplications._id}/resume`, 'GET', null, false)).status, 401);
    const resumeResponse = await request(`/api/admin/jobApplications/${created.jobApplications._id}/resume`); assert.equal(resumeResponse.status, 200); assert.match(resumeResponse.headers.get('content-disposition'), /attachment/);
  });
  await t.test('public submissions enforce server-owned statuses and closed job restrictions', async () => {
    const enquiry = { fullName: 'Public Visitor', email: 'visitor@example.com', mobileNumber: '9876543210', enquiryType: 'General', message: '=SUM(1+1)' };
    assert.equal((await request('/api/public/enquiries', 'POST', { ...enquiry, status: 'Closed' }, false)).status, 400);
    assert.equal((await request('/api/public/enquiries', 'POST', enquiry, false)).status, 201);
    assert.equal((await request('/api/public/enquiries', 'POST', { ...enquiry, referenceId: created.projects._id }, false)).status, 400);
    await request(`/api/admin/jobs/${created.jobs._id}`, 'PATCH', { status: 'Closed' });
    const application = { jobId: created.jobs._id, fullName: 'Visitor', email: 'visitor@example.com', mobileNumber: '9876543210', resume };
    assert.equal((await request('/api/public/applications', 'POST', application, false)).status, 400);
  });
  await t.test('portfolio drafts, publishing, dynamic projects, related categories and brochures', async () => {
    const make = async (resource, data) => {
      const response = await request(`/api/admin/${resource}`, 'POST', data);
      assert.equal(response.status, 201, JSON.stringify(response.result)); return response.result.data;
    };
    const category = await make('productCategories', { name: 'Pickles', products: [{ name: 'Mango pickle' }], relatedServices: [created.services._id] });
    assert.equal(category.isPublished, false); assert.equal(category.products.length, 1); assert.ok(category.products[0]._id);
    assert.equal(category.entryCount, undefined);
    assert.equal((await request(`/api/public/productCategories/${category.slug}`, 'GET', null, false)).status, 404);
    assert.equal((await request(`/api/admin/productCategories/${category._id}`, 'PATCH', { isPublished: true })).status, 400);
    assert.equal((await request('/api/admin/productCategories', 'POST', { name: 'Invalid products', products: [{ name: '' }] })).status, 400);
    const pdf = new FormData(); pdf.append('file', new Blob(['%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF'], { type: 'application/pdf' }), 'brochure.pdf');
    const brochure = await request('/api/admin/uploads/brochure', 'POST', pdf); assert.equal(brochure.status, 201);
    assert.match(brochure.result.url, /^\/uploads\/.+\.pdf$/);
    assert.equal((await request(brochure.result.url, 'GET', null, false)).status, 200);
    const published = await request(`/api/admin/productCategories/${category._id}`, 'PATCH', { thumbnailImage: image, brochure: brochure.result.url, isPublished: true });
    assert.equal(published.status, 200); assert.equal(published.result.data.bannerImage, image);
    const second = await make('productCategories', { name: 'Pickles' }); assert.equal(second.slug, 'pickles-2');
    const project = await make('projects', { title: 'Pickle Processing', clientName: 'Client Specific', productCategoryTitle: 'Pickle Processing & Packing', productsHandled: ['Ambient pickle', 'Chilled paste'], additionalInformation: [{ label: 'Capacity', value: '60 MT/day' }] });
    assert.equal(project.isPublished, false);
    assert.equal((await request(`/api/admin/projects/${project._id}`, 'PATCH', { isPublished: true })).status, 400);
    assert.equal((await request(`/api/admin/projects/${project._id}`, 'PATCH', { productCategories: ['not-an-id'] })).status, 400);
    assert.equal((await request(`/api/admin/projects/${project._id}`, 'PATCH', { productCategories: [new mongoose.Types.ObjectId()] })).status, 400);
    assert.equal((await request(`/api/admin/projects/${project._id}`, 'PATCH', { productCategories: [category._id], thumbnailImage: image, projectScope: ['  '], isPublished: true })).status, 400);
    const update = await request(`/api/admin/projects/${project._id}`, 'PATCH', { productCategories: [category._id], thumbnailImage: image, galleryImages: [image], projectScope: ['Process design', 'Packing line'], isPublished: true, isFeatured: true });
    assert.equal(update.status, 200, JSON.stringify(update.result)); assert.equal(update.result.data.clientName, 'Client Specific');
    assert.deepEqual(update.result.data.productsHandled, [{ name: 'Ambient pickle', image: '' }, { name: 'Chilled paste', image: '' }]);
    assert.equal(update.result.data.additionalInformation[0].value, '60 MT/day');
    assert.equal(update.result.data.bannerImage, image);
    const related = await make('projects', { title: 'Another Pickle Project', clientName: 'Other Client', productCategories: [category._id], thumbnailImage: image, projectScope: ['Packing'], isPublished: true });
    const unrelated = await make('projects', { title: 'Unrelated Draft', clientName: 'Other', productCategories: [second._id] });
    const detail = await request(`/api/public/projects/${project.slug}`, 'GET', null, false);
    assert.deepEqual(detail.result.data.relatedProjects.map(row => row._id), [related._id]);
    assert.equal(detail.result.data.categoryDetails[0].name, 'Pickles');
    assert.equal((await request(`/api/admin/productCategories/${category._id}`, 'DELETE')).status, 409);
    assert.equal((await request(`/api/admin/services/${created.services._id}`, 'DELETE')).status, 409);
    assert.equal((await request(`/api/admin/projects?category=${category._id}&status=Published&search=Pickle&limit=1`)).result.pagination.total, 2);
    assert.equal((await request('/api/admin/projects?category=invalid')).status, 400);
    assert.equal((await request('/api/admin/projects?status=invalid')).status, 400);
    assert.equal((await request('/api/public/projects?status=Draft', 'GET', null, false)).result.data.some(row => row._id === unrelated._id), false);
    const preserved = await request(`/api/admin/projects/${project._id}`, 'PATCH', { location: 'Kochi' });
    assert.equal(preserved.result.data.thumbnailImage, image); assert.deepEqual(preserved.result.data.galleryImages, [image]);
    const withProducts = await request(`/api/admin/projects/${project._id}`, 'PATCH', { productsHandled: [{ name: 'Client-specific pickle', image }, { name: 'Chilled paste', image: '' }] });
    assert.equal(withProducts.status, 200); assert.equal(withProducts.result.data.productsHandled[0].image, image);
    assert.equal((await request(`/api/public/projects/${project.slug}`, 'GET', null, false)).result.data.productsHandled[0].image, image);
    const unrelatedUpdate = await request(`/api/admin/projects/${project._id}`, 'PATCH', { brandName: 'Brand' });
    assert.equal(unrelatedUpdate.result.data.productsHandled[0].image, image);
    for (const productsHandled of [[{ name: '', image }], [{ name: 'Bad', image: 'https://example.com/file.png' }], [{ name: 'Bad', image, unknown: true }], [{ name: 'Missing file', image: '/uploads/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.png' }]]) assert.equal((await request(`/api/admin/projects/${project._id}`, 'PATCH', { productsHandled })).status, 400);
    // Old string-array documents remain editable without migrating or losing their names.
    await models.projects.collection.updateOne({ _id: new mongoose.Types.ObjectId(project._id) }, { $set: { productsHandled: ['Legacy product'] } });
    assert.deepEqual((await request(`/api/admin/projects/${project._id}`)).result.data.productsHandled, [{ name: 'Legacy product', image: '' }]);
    assert.equal((await request(`/api/admin/projects/${project._id}`, 'PATCH', { location: 'Pune' })).status, 200);
    assert.equal((await request(`/api/admin/projects/${project._id}`, 'PATCH', { shortDescription: 'Obsolete' })).status, 400);
    for (const row of [project, related, unrelated]) assert.equal((await request(`/api/admin/projects/${row._id}`, 'DELETE')).status, 204);
    for (const row of [category, second]) assert.equal((await request(`/api/admin/productCategories/${row._id}`, 'DELETE')).status, 204);
  });
  await t.test('dynamic service sections persist order, validate references and hydrate published selections', async () => {
    const make = async body => { const response = await request('/api/admin/services', 'POST', { bannerImage: image, ...body }); assert.equal(response.status, 201, JSON.stringify(response.result)); return response.result.data; };
    assert.equal((await request('/api/admin/services', 'POST', { serviceName: 'No banner' })).status, 400);
    const supporting = await make({ serviceName: 'Dynamic supporting', status: 'Published' });
    const draft = await make({ serviceName: 'Dynamic draft', status: 'Draft' });
    const supporting2 = await make({ serviceName: 'Dynamic second supporting', slug: 'abcdefabcdefabcdefabcdef', status: 'Published' });
    assert.equal((await request('/api/public/services/' + supporting2.slug)).result.data._id, supporting2._id);
    const sections = [
      { id: 'scope-a', type: 'serviceScope', layout: 'horizontalStackingCards', items: [{ title: 'One', description: '<p>Full copy</p><script>unsafe()</script>' }] },
      { id: 'scope-b', type: 'serviceScope', layout: 'interactiveIndex', items: Array.from({ length: 12 }, (_, i) => ({ title: 'Item ' + i })) },
      { id: 'portfolio', type: 'productPortfolio', layout: 'masonryMarquee', portfolioItems: [{ portfolio: created.productCategories._id, descriptionOverride: '<p>Override</p><script>unsafe()</script>' }] },
      { id: 'related', type: 'supportingServices', layout: 'animatedLinks', relatedServices: [draft._id, supporting._id, supporting2._id] },
      { id: 'hidden', type: 'bottomCTA', layout: 'minimalCTA', visible: false, heading: 'Hidden' },
    ];
    const service = await make({ serviceName: 'A brand new dynamic service', bannerHeading: 'Dynamic banner', status: 'Published', sections });
    let response = await request('/api/public/services/' + service.slug);
    assert.equal(response.status, 200);
    const publicSections = response.result.data.sections;
    assert.deepEqual(publicSections.map(section => section.id), ['scope-a', 'scope-b', 'portfolio', 'related']);
    assert.equal(publicSections[0].items[0].description, '<p>Full copy</p>');
    assert.equal(publicSections[2].portfolios[0].slug, created.productCategories.slug);
    assert.equal(publicSections[2].portfolios[0].description, '<p>Override</p>');
    assert.deepEqual(publicSections[3].services.map(item => item._id), [supporting._id, supporting2._id]);
    const edited = await request('/api/admin/services/' + service._id, 'PATCH', { sections: [...sections].reverse() });
    assert.equal(edited.status, 200); assert.equal(edited.result.data.sections[0].id, 'hidden');
    assert.equal((await request('/api/admin/services/' + service._id, 'PATCH', { sections: [{ ...sections[0], layout: 'animatedList' }] })).status, 400);
    assert.equal((await request('/api/admin/services/' + service._id, 'PATCH', { sections: [sections[0], sections[0]] })).status, 400);
    assert.equal((await request('/api/admin/services/' + service._id, 'PATCH', { sections: [{ ...sections[3], relatedServices: [service._id] }] })).status, 400);
    assert.equal((await request('/api/admin/services/' + service._id, 'PATCH', { sections: [{ ...sections[2], portfolioItems: [{ portfolio: new mongoose.Types.ObjectId() }] }] })).status, 400);
    assert.equal((await request('/api/admin/productCategories/' + created.productCategories._id, 'DELETE')).status, 409);
    await request('/api/admin/services/' + supporting._id, 'PATCH', { serviceName: 'Renamed supporting' });
    response = await request('/api/public/services/' + service.slug);
    assert.equal(response.result.data.sections.find(section => section.id === 'related').services[0].serviceName, 'Renamed supporting');
    const enquiry = await request('/api/public/enquiries', 'POST', { fullName: 'Service visitor', email: 'visitor@example.com', mobileNumber: '9876543210', enquiryType: 'Service', referenceId: service._id, message: 'Discuss this service' }, false);
    assert.equal(enquiry.status, 201);
    await models.enquiries.deleteOne({ _id: enquiry.result.data._id });
    for (const row of [service, supporting, supporting2, draft]) assert.equal((await request('/api/admin/services/' + row._id, 'DELETE')).status, 204);
  });
  await t.test('prevent orphaned references and delete records in dependency order', async () => {
    for (const resource of ['productCategories', 'jobs', 'blogCategories']) assert.equal((await request(`/api/admin/${resource}/${created[resource]._id}`, 'DELETE')).status, 409);
    const allEnquiries = (await request('/api/admin/enquiries')).result.data;
    for (const row of allEnquiries) assert.equal((await request(`/api/admin/enquiries/${row._id}`, 'DELETE')).status, 204);
    for (const resource of ['jobApplications', 'projects', 'blogs', 'teamMembers', 'jobs', 'blogCategories', 'productCategories', 'clients']) assert.equal((await request(`/api/admin/${resource}/${created[resource]._id}`, 'DELETE')).status, 204);
    for (const service of (await request('/api/admin/services')).result.data) assert.equal((await request(`/api/admin/services/${service._id}`, 'DELETE')).status, 204);
  });
  await t.test('logout revokes JWT', async () => { assert.equal((await request('/api/auth/logout', 'POST')).status, 200); assert.equal((await request('/api/auth/me')).status, 401); assert.equal((await request('/api/auth/refresh', 'POST')).status, 401); });
});
