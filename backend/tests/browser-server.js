// Disposable database/API for browser tests. Does not read backend/.env.
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const database = `beyzon_test_${randomUUID().replaceAll('-', '')}`;
const temp = await mkdtemp(path.join(os.tmpdir(), 'beyzon-browser-'));
process.env.JWT_SECRET = randomUUID() + randomUUID();
process.env.UPLOAD_DIR = path.join(temp, 'images'); process.env.PRIVATE_UPLOAD_DIR = path.join(temp, 'resumes');
process.env.CORS_ORIGINS = 'http://localhost:3100,http://localhost:3101';
const apiPort = Number(process.env.BROWSER_TEST_API_PORT || 5015);
process.env.API_URL = `http://127.0.0.1:${apiPort}`;
process.env.NEXT_PUBLIC_API_URL = `http://localhost:${apiPort}`;
const { app } = await import('../src/app.js');
const { models } = await import('../src/models/index.js');
const { router } = await import('../src/routes/index.js');
await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', { dbName: database, serverSelectionTimeoutMS: 5000 });
await Promise.all(Object.values(models).map(model => model.init()));
await models.admins.create({ fullName: 'Browser Administrator', email: 'browser@example.com', passwordHash: await bcrypt.hash('browser-test-password', 12) });
const server = app.listen(apiPort, '127.0.0.1');
// Own exact child processes for reliable Windows teardown, without intermediate npm/cmd processes.
const root = fileURLToPath(new URL('../../', import.meta.url));
const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
const children = [['admin', '3101'], ['frontend', '3100']].map(([workspace, port]) => spawn(process.execPath, [next, 'start', '--port', port], { cwd: path.join(root, workspace), env: process.env, stdio: 'inherit', windowsHide: true }));
let closing = false;
async function cleanup() { if (closing) return; closing = true; for (const child of children) child.kill('SIGTERM'); server.close(); if (mongoose.connection.name === database) await mongoose.connection.dropDatabase(); await mongoose.disconnect(); if (temp.startsWith(path.join(os.tmpdir(), 'beyzon-browser-'))) await rm(temp, { recursive: true, force: true }); process.exit(0); }
process.on('SIGINT', cleanup); process.on('SIGTERM', cleanup);
router.get('/__test_ready', async (req, res) => { try { const results = await Promise.all(['http://localhost:3101/login', 'http://localhost:3100'].map(url => fetch(url, { signal: AbortSignal.timeout(2000) }))); res.status(results.every(result => result.ok) ? 200 : 503).json({ ready: results.every(result => result.ok) }); } catch { res.status(503).json({ ready: false }); } });
// Playwright hits this when teardown cannot send graceful signals on Windows.
router.post('/__test_cleanup', async (req, res) => { res.end(); await cleanup(); });
