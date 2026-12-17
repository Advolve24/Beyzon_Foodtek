import { test } from 'node:test';
import assert from 'node:assert/strict';
import { models, editable } from '../src/models/index.js';

test('service keywords are optional for existing content and editable for new content', async () => {
  const legacy = new models.services({ serviceName: 'Existing service' });
  await legacy.validate();
  assert.deepEqual(legacy.secondaryKeywords, []);
  assert.ok(editable.services.includes('primarySeoKeyword'));
  assert.ok(editable.services.includes('secondaryKeywords'));
  const service = new models.services({ serviceName: 'New service', primarySeoKeyword: '  Food processing  ', secondaryKeywords: [' Plant design ', '', '  ', 'Consultancy'] });
  await service.validate();
  assert.equal(service.primarySeoKeyword, 'Food processing');
  assert.deepEqual(service.toObject().secondaryKeywords, ['Plant design', 'Consultancy']);
});

test('service keywords preserve long values and unrestricted keyword counts', async () => {
  for (const keywords of [
    { primarySeoKeyword: 'x'.repeat(201) },
    { secondaryKeywords: ['x'.repeat(201)] },
    { secondaryKeywords: Array(101).fill('keyword') },
  ]) {
    const service = new models.services({ serviceName: 'Service', ...keywords });
    await service.validate();
    if (keywords.primarySeoKeyword) assert.equal(service.primarySeoKeyword, keywords.primarySeoKeyword);
    if (keywords.secondaryKeywords) assert.deepEqual(service.toObject().secondaryKeywords, keywords.secondaryKeywords);
  }
});
