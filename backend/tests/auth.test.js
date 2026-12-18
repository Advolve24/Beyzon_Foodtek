import { test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { authenticate } from '../src/middleware/security.js';
import { createSessionToken, refresh } from '../src/controllers/auth.js';
import { models } from '../src/models/index.js';
import session from '../../shared/admin-session.json' with { type: 'json' };

process.env.JWT_SECRET = randomUUID() + randomUUID();
const admin = { _id: '507f1f77bcf86cd799439011', tokenVersion: 2 };
const request = token => ({ headers: { authorization: `Bearer ${token}` } });
const verify = token => jwt.verify(token, process.env.JWT_SECRET, { issuer: 'beyzon-api', audience: 'beyzon-admin', algorithms: ['HS256'] });

test('an authenticated session can renew with the same revocation version and full lifetime', async context => {
  context.mock.method(models.admins, 'findById', async () => admin);
  const token = jwt.sign({ version: admin.tokenVersion, iat: Math.floor(Date.now() / 1000) - 3600 }, process.env.JWT_SECRET, { subject: admin._id, issuer: 'beyzon-api', audience: 'beyzon-admin', expiresIn: session.lifetimeSeconds });
  const req = request(token);
  let error, result;
  await authenticate(req, {}, value => { error = value; });
  assert.equal(error, undefined);
  refresh(req, { json(value) { result = value; } });
  const renewed = verify(result.token);
  assert.equal(renewed.sub, admin._id);
  assert.equal(renewed.version, admin.tokenVersion);
  assert.equal(renewed.exp - renewed.iat, session.lifetimeSeconds);
  assert.ok(renewed.exp > verify(token).exp);
});

test('expired and revoked sessions cannot authenticate for renewal', async context => {
  context.mock.method(models.admins, 'findById', async () => ({ ...admin, tokenVersion: admin.tokenVersion + 1 }));
  const expired = jwt.sign({ version: admin.tokenVersion }, process.env.JWT_SECRET, { subject: admin._id, issuer: 'beyzon-api', audience: 'beyzon-admin', expiresIn: -1 });
  for (const token of [expired, createSessionToken(admin), 'invalid-token']) {
    let error;
    await authenticate(request(token), {}, value => { error = value; });
    assert.equal(error.status, 401);
  }
});

test('temporary database failures are not reported as expired credentials', async context => {
  const unavailable = new Error('Database temporarily unavailable');
  context.mock.method(models.admins, 'findById', async () => { throw unavailable; });
  let error;
  await authenticate(request(createSessionToken(admin)), {}, value => { error = value; });
  assert.equal(error, unavailable);
  assert.notEqual(error.status, 401);
});
