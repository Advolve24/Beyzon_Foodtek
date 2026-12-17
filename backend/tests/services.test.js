import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { models } from '../src/models/index.js';
import { normalizeServiceSections, sectionTypes } from '../src/models/service.js';
import { migrateServices } from '../src/scripts/migrate-services.js';

const image = '/uploads/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.png';
test('all compatible service layouts, repeated types and long, unrestricted content validate', async () => {
  const sections = Object.entries(sectionTypes).flatMap(([type, config]) => config.layouts.map(layout => ({ id: randomUUID(), type, layout, heading: 'Heading', description: 'Long content '.repeat(10000) })));
  sections.push(...Array.from({ length: 40 }, () => ({ id: randomUUID(), type: 'serviceScope', layout: 'interactiveIndex', items: Array.from({ length: 55 }, (_, index) => ({ title: `Scope ${index}`, description: 'Full content '.repeat(300), image: '' })) })));
  const service = new models.services({ serviceName: 'Future service', bannerImage: image, status: 'Published', sections });
  await service.validate();
  assert.equal(service.sections.length, sections.length);
  assert.equal(service.sections.at(-1).items.length, 55);
  assert.equal(service.sections[0].description, sections[0].description.trim());
});
test('invalid combinations, duplicate section IDs and missing published banners are rejected', async () => {
  const section = { id: 'stable-id', type: 'contentList', layout: 'animatedList' };
  for (const values of [
    { sections: [{ ...section, layout: 'stickyNumberReveal' }] },
    { sections: [section, section] },
    { sections: [{ ...section, type: 'unknown' }] },
    { status: 'Published' },
  ]) await assert.rejects(new models.services({ serviceName: 'Validation', ...values }).validate(), { name: 'ValidationError' });
});
test('legacy sections keep complete text, images, icons, visibility and stable IDs', () => {
  const original = [{ type: 'scope', heading: 'Scope', scopeHeading: 'Original heading', items: [{ title: 'Design', description: 'Complete original', icon: 'Layers' }], hidden: true }, { type: 'approach', backgroundImage: image }, { type: 'journey', steps: [{ name: 'Commission', icon: 'Check' }] }];
  const normalized = normalizeServiceSections(original, 'record');
  assert.deepEqual(normalized, normalizeServiceSections(original, 'record'));
  assert.equal(normalized[0].visible, false);
  assert.deepEqual(normalized[0].items, original[0].items);
  assert.equal(normalized[0].scopeHeading, 'Original heading');
  assert.equal(normalized[1].image, image);
  assert.equal(normalized[1].backgroundImage, image);
  assert.equal(normalized[2].steps[0].title, 'Commission');
  assert.equal(normalized[2].steps[0].name, 'Commission');
});
test('service migration defaults to dry-run, archives full originals, preserves references and is idempotent', async () => {
  const database = `beyzon_test_${randomUUID().replaceAll('-', '')}`;
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', { dbName: database, serverSelectionTimeoutMS: 5000 });
  const db = mongoose.connection.db;
  try {
    const original = { _id: new mongoose.Types.ObjectId(), serviceName: 'Existing service', slug: 'existing-service', status: 'Published', bannerImage: image, obsoleteButValuable: 'Never discard', sections: [{ type: 'supporting', heading: 'Original', relatedServices: [new mongoose.Types.ObjectId()] }, { type: 'journey', steps: [{ name: 'Original step', icon: 'Check' }] }], updatedAt: new Date('2020-01-01') };
    await db.collection('services').insertOne(original);
    assert.equal((await migrateServices(db)).mode, 'dry-run');
    assert.equal(await db.collection('serviceMigrationBackups').countDocuments(), 0);
    assert.deepEqual(await db.collection('services').findOne({ _id: original._id }), original);
    assert.equal((await migrateServices(db, { apply: true })).services, 1);
    const migrated = await db.collection('services').findOne({ _id: original._id });
    assert.equal(migrated.slug, original.slug);
    assert.equal(migrated.obsoleteButValuable, original.obsoleteButValuable);
    assert.equal(migrated.sections[0].type, 'supportingServices');
    assert.deepEqual(migrated.sections[0].relatedServices, original.sections[0].relatedServices);
    assert.deepEqual(migrated.updatedAt, original.updatedAt);
    assert.deepEqual((await db.collection('serviceMigrationBackups').findOne({ _id: String(original._id) })).original, original);
    assert.equal((await migrateServices(db, { apply: true })).services, 0);
  } finally {
    assert.match(mongoose.connection.name, /^beyzon_test_[a-f0-9]{32}$/);
    await mongoose.connection.dropDatabase(); await mongoose.disconnect();
  }
});
