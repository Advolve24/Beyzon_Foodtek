import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { migratePortfolio } from '../src/scripts/migrate-portfolio.js';

test('portfolio migration is dry-run by default, preserves originals and IDs, and is repeatable', async () => {
  const database = `beyzon_test_${randomUUID().replaceAll('-', '')}`;
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', { dbName: database, serverSelectionTimeoutMS: 5000 });
  const db = mongoose.connection.db;
  try {
    const categoryId = new mongoose.Types.ObjectId(); const segmentId = new mongoose.Types.ObjectId(); const clientId = new mongoose.Types.ObjectId(); const projectId = new mongoose.Types.ObjectId(); const enquiryId = new mongoose.Types.ObjectId();
    const image = '/uploads/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.png';
    const original = { _id: projectId, clientId, processingArea: 'Legacy Plant', slug: 'legacy-plant', projectImage: image, relatedProductCategories: [categoryId, segmentId, new mongoose.Types.ObjectId()], relatedServices: [], description: '<p>Design and commissioning</p>', capacity: '60 MT/day', challenges: 'Preserve in archive', status: 'Published', createdAt: new Date('2020-01-01'), updatedAt: new Date('2021-01-01') };
    original.productsHandled = [{ name: 'Milk', image }];
    await db.collection('clients').insertOne({ _id: clientId, clientName: 'Original Client', cities: ['Kochi'] });
    await db.collection('productCategories').insertOne({ _id: categoryId, categoryName: 'Dairy', slug: 'dairy', categoryImage: image, productsHandled: [{ productName: 'Milk', productImage: image }], entryCount: 99, status: 'Published' });
    await db.collection('segments').insertOne({ _id: segmentId, name: 'Pickles', status: 'Published' });
    await db.collection('projects').insertOne(original);
    await db.collection('enquiries').insertOne({ _id: enquiryId, enquiryType: 'Segments', referenceId: segmentId });
    const dry = await migratePortfolio(db);
    assert.equal(dry.mode, 'dry-run'); assert.equal(dry.categories, 2); assert.equal(dry.projects, 1); assert.equal(dry.enquiries, 1);
    assert.equal(await db.collection('portfolioMigrationBackups').countDocuments(), 0);
    assert.deepEqual(await db.collection('projects').findOne({ _id: projectId }), original);
    const result = await migratePortfolio(db, { apply: true });
    assert.equal(result.downgraded, 1); assert.equal(result.warnings.length, 1);
    const project = await db.collection('projects').findOne({ _id: projectId });
    assert.equal(project.title, 'Legacy Plant'); assert.equal(project.clientName, 'Original Client'); assert.equal(project.slug, 'legacy-plant');
    assert.deepEqual(project.productCategories, [categoryId, segmentId]); assert.deepEqual(project.projectScope, ['Design and commissioning']);
    assert.deepEqual(project.productsHandled, [{ name: 'Milk', image }]);
    assert.equal(project.additionalInformation[0].value, '60 MT/day'); assert.equal(project.processingArea, undefined);
    assert.equal(project.createdAt.toISOString(), original.createdAt.toISOString());
    assert.deepEqual((await db.collection('portfolioMigrationBackups').findOne({ _id: `projects:${projectId}` })).original, original);
    assert.equal(await db.collection('segments').countDocuments(), 1);
    assert.equal((await db.collection('enquiries').findOne({ _id: enquiryId })).enquiryType, 'Product Portfolio');
    assert.equal(String((await db.collection('enquiries').findOne({ _id: enquiryId })).referenceId), String(segmentId));
    const category = await db.collection('productCategories').findOne({ _id: categoryId });
    assert.equal(category.products[0].name, 'Milk'); assert.ok(category.products[0]._id); assert.equal(category.entryCount, undefined);
    const repeat = await migratePortfolio(db, { apply: true });
    assert.equal(repeat.projects, 0); assert.equal(repeat.categories, 0); assert.equal(repeat.enquiries, 0);
    assert.equal(await db.collection('portfolioMigrationBackups').countDocuments(), 4);
  } finally {
    assert.match(mongoose.connection.name, /^beyzon_test_[a-f0-9]{32}$/);
    await mongoose.connection.dropDatabase(); await mongoose.disconnect();
  }
});
