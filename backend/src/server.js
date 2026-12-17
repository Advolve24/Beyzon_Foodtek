import mongoose from 'mongoose';
import { getMongoUri, loadEnvironment, mongoConnectionFailure } from './config.js';
loadEnvironment();
const mongoUri = getMongoUri();
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('Set a JWT_SECRET of at least 32 characters in backend/.env.');
const { app } = await import('./app.js');
try {
  // Allow Atlas discovery and transient network delays before failing startup.
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 30000 });
  const server = app.listen(Number(process.env.PORT) || 5000, () => console.log(`Beyzon API listening on ${Number(process.env.PORT) || 5000}`));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => { await mongoose.disconnect(); process.exit(0); }));
} catch (error) {
  console.error(mongoConnectionFailure(error));
  await mongoose.disconnect();
  process.exitCode = 1;
}
