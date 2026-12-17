import { getMongoUri, loadEnvironment } from '../config.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { models } from '../models/index.js';
loadEnvironment();
if (!process.env.MONGODB_URI || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || Buffer.byteLength(process.env.ADMIN_PASSWORD) < 10 || Buffer.byteLength(process.env.ADMIN_PASSWORD) > 72) throw new Error('Set MONGODB_URI, ADMIN_EMAIL (email or username) and ADMIN_PASSWORD (10–72 bytes).');
await mongoose.connect(getMongoUri());
try {
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const existing = await models.admins.findOne({ email });
  if (existing && !process.argv.includes('--update-password')) throw new Error('Admin already exists. Use --update-password to explicitly update this account.');
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  if (existing) { existing.passwordHash = passwordHash; existing.tokenVersion += 1; await existing.save(); }
  else await models.admins.create({ email, fullName: process.env.ADMIN_NAME || 'Administrator', passwordHash });
  console.log(existing ? 'Administrator credentials updated.' : 'Administrator created.');
} finally { await mongoose.disconnect(); }
