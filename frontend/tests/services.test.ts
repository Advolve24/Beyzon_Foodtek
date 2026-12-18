import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asset } from '../src/lib/content';
import { publishedServices } from '../src/lib/published-services';
import { serviceCatalogue, serviceListingItems } from '../src/lib/service-catalogue';

test('published services replace previews and use backend titles, images, copy and slugs', () => {
  const items = serviceListingItems([
    { serviceName: 'Custom Engineering', slug: 'custom-engineering', subtitle: 'Backend description', thumbnailImage: '/uploads/custom.jpg', status: 'Published' },
    { serviceName: 'Food Plant Design', slug: 'renamed-plant-design', introduction: '<p>Updated plant design.</p>', bannerImage: '/uploads/banner.jpg', status: 'Published' },
    { serviceName: 'Private draft', slug: 'private-draft', status: 'Draft' },
  ]);
  assert.deepEqual(items.map(item => item.title), ['Custom Engineering', 'Food Plant Design']);
  assert.equal(items[0].summary, 'Backend description');
  assert.equal(items[0].image, asset('/uploads/custom.jpg'));
  assert.equal(items[1].slug, 'renamed-plant-design');
  assert.equal(items[1].image, asset('/uploads/banner.jpg'));
  assert.equal(items[1].summary, 'Updated plant design.');
});

test('missing backend images use a local placeholder without replacing published content', () => {
  const items = serviceListingItems([{ serviceName: 'New Service', slug: 'new-service', status: 'Published' }]);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'New Service');
  assert.equal(items[0].image, '/images/project-processing-hd.jpg');
  assert.equal(serviceListingItems([]), serviceCatalogue);
});

test('fetches every services page while preserving backend display order', async context => {
  const requested: string[] = [];
  context.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    const url = new URL(String(input));
    requested.push(url.pathname + url.search);
    const page = Number(url.searchParams.get('page') || 1);
    return Response.json({ data: [{ _id: `service-${page}`, serviceName: `Service ${page}`, slug: `service-${page}` }], pagination: { pages: 2 } });
  });
  const result = await publishedServices();
  assert.deepEqual(result.data.map(item => item._id), ['service-1', 'service-2']);
  assert.deepEqual(requested, ['/api/public/services?limit=100', '/api/public/services?limit=100&page=2']);
});

test('an API failure keeps the service previews available', async context => {
  context.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 503 }));
  const result = await publishedServices();
  assert.ok(result.error);
  assert.equal(serviceListingItems(result.data), serviceCatalogue);
});
