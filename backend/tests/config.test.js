import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getMongoUri, mongoConnectionFailure } from '../src/config.js';

test('MongoDB configuration accepts encoded credentials and rejects malformed URIs without exposing secrets', () => {
  const previous = process.env.MONGODB_URI;
  try {
    process.env.MONGODB_URI = 'mongodb+srv://admin:example%40password@cluster.example.com/beyzon';
    assert.equal(getMongoUri(), process.env.MONGODB_URI);
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/beyzon';
    assert.equal(getMongoUri(), process.env.MONGODB_URI);
    for (const uri of ['invalid-uri-with-secret', 'mongodb+srv://admin:example@password@cluster.example.com/beyzon']) {
      process.env.MONGODB_URI = uri;
      assert.throws(getMongoUri, error => error.message.includes('percent-encode') && !error.message.includes(uri) && !error.message.includes('example@password'));
    }
    delete process.env.MONGODB_URI;
    assert.throws(getMongoUri, /Set MONGODB_URI/);
  } finally {
    if (previous === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previous;
  }
});

test('connection errors give actionable guidance without printing credentials or topology dumps', () => {
  const secret = 'mongodb+srv://admin:private-password@example.mongodb.net/db';
  const topology = { type: 'ReplicaSetNoPrimary', servers: new Map() };
  assert.match(mongoConnectionFailure({ code: 18, message: secret }), /authentication failed/);
  assert.match(mongoConnectionFailure({ code: 'ETIMEOUT', syscall: 'querySrv', message: secret }), /DNS lookup failed/);
  assert.match(mongoConnectionFailure({ code: 'ENOTFOUND' }), /DNS lookup failed/);
  const message = mongoConnectionFailure({ name: 'MongooseServerSelectionError', reason: topology, message: secret });
  assert.match(message, /Network Access/); assert.match(message, /27017/);
  assert.ok(!message.includes(secret)); assert.ok(!message.includes('private-password')); assert.ok(!message.includes('ReplicaSetNoPrimary'));
});
