import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';

export function loadEnvironment() {
  dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
}

export function getMongoUri() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error('Set MONGODB_URI in backend/.env.');
  try {
    // The driver parses options here without connecting or exposing the URI in our error.
    new mongoose.mongo.MongoClient(uri);
  } catch {
    throw new Error('Invalid MONGODB_URI in backend/.env. Use mongodb:// or mongodb+srv:// and percent-encode special characters in the username/password (for example, @ becomes %40).');
  }
  return uri;
}

export function mongoConnectionFailure(error) {
  if (error?.code === 18 || error?.codeName === 'AuthenticationFailed') return 'MongoDB authentication failed. Check the database user credentials and permissions in Atlas.';
  if (['ENOTFOUND', 'EAI_AGAIN'].includes(error?.code) || error?.syscall?.startsWith('query')) return 'MongoDB DNS lookup failed. Check your internet connection, DNS resolver, and the Atlas cluster status.';
  return 'MongoDB connection failed after waiting up to 30 seconds. Check that the database is available. For Atlas, confirm your current public IP is in Network Access and your network allows outbound TCP port 27017. Retry once connectivity is restored.';
}
