import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import { normalizeServiceSections } from '../models/service.js';
import { getMongoUri, loadEnvironment } from '../config.js';

/** Dry-run first. Original records are archived before any compare-and-swap update. */
export async function migrateServices(db, { apply = false } = {}) {
  const report = { mode: apply ? 'apply' : 'dry-run', services: 0, warnings: [] };
  const collection = db.collection('services');
  for await (const original of collection.find({ _serviceVersion: { $ne: 1 } })) {
    const sections = normalizeServiceSections(original.sections || [], String(original._id));
    if (!original.bannerImage) report.warnings.push(`${original._id}: no banner image; existing content preserved for review.`);
    if (sections.some(section => !section.layout)) throw new Error(`Unknown section type in ${original._id}. No values were removed.`);
    report.services++;
    if (!apply) continue;
    await db.collection('serviceMigrationBackups').updateOne({ _id: String(original._id) }, { $setOnInsert: { original, archivedAt: new Date() } }, { upsert: true });
    const next = { ...original, bannerHeading: original.bannerHeading || original.serviceName || '', sections, _serviceVersion: 1 };
    const result = await collection.replaceOne(original, next);
    if (result.matchedCount !== 1) throw new Error(`Concurrent edit to ${original._id}; original backup preserved. Retry after pausing edits.`);
  }
  return report;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  loadEnvironment();
  try { await mongoose.connect(getMongoUri()); console.log(JSON.stringify(await migrateServices(mongoose.connection.db, { apply: process.argv.includes('--apply') }), null, 2)); }
  finally { await mongoose.disconnect(); }
}
