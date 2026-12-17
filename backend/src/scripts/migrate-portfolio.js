import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import sanitizeHtml from 'sanitize-html';
import { models } from '../models/index.js';
import { getMongoUri, loadEnvironment } from '../config.js';

const plain = value => sanitizeHtml(String(value || ''), { allowedTags: [], allowedAttributes: {} }).trim();
const strings = value => (Array.isArray(value) ? value : value ? [value] : []).map(item => plain(typeof item === 'object' ? item.name || item.productName || item.title || '' : item)).filter(Boolean);
const baseSlug = value => plain(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180) || 'entry';

// Explicitly invoked maintenance task; never runs during application startup.
export async function migratePortfolio(db, { apply = false } = {}) {
  const report = { mode: apply ? 'apply' : 'dry-run', categories: 0, projects: 0, enquiries: 0, downgraded: 0, warnings: [] };
  const archives = db.collection('portfolioMigrationBackups');
  const categories = db.collection('productCategories');
  const projects = db.collection('projects');
  const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map(item => item.name);
  const sources = ['productCategories', ...['segments', 'Segments', 'productSegments', 'productcategories'].filter(name => names.includes(name))];
  const knownCategories = new Set();
  const slugSets = { productCategories: new Set(), projects: new Set() };
  const plans = [];
  for (const [key, collection] of [['productCategories', categories], ['projects', projects]]) {
    for (const row of await collection.find({}, { projection: { slug: 1 } }).toArray()) if (row.slug) slugSets[key].add(row.slug);
  }
  function slugFor(key, old, title) {
    if (old.slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(old.slug)) { slugSets[key].add(old.slug); return old.slug; }
    const base = baseSlug(title); let value = base; let suffix = 2;
    while (slugSets[key].has(value)) value = `${base}-${suffix++}`;
    slugSets[key].add(value); return value;
  }
  async function write(source, destination, old, next) {
    plans.push({ source, destination, old, next });
  }
  async function commit({ source, destination, old, next }) {
    const archiveId = `${source}:${old._id}`;
    await archives.updateOne({ _id: archiveId }, { $setOnInsert: { source, original: old, archivedAt: new Date(), version: 2 } }, { upsert: true });
    if (source !== destination.collectionName) {
      const existing = await destination.findOne({ _id: old._id });
      if (existing) throw new Error(`ID collision for ${archiveId}; resolve manually. No source records were deleted.`);
      await destination.insertOne(next);
    } else {
      // Compare the full original snapshot so concurrent edits cannot be overwritten.
      const result = await destination.replaceOne(old, next);
      if (result.matchedCount !== 1) throw new Error(`Concurrent change to ${archiveId}; stop writes and retry.`);
    }
  }
  const serviceIds = new Set((await db.collection('services').find({}, { projection: { _id: 1 } }).toArray()).map(row => String(row._id)));
  for (const source of sources) {
    for await (const old of db.collection(source).find()) {
      if (source !== 'productCategories' && await categories.findOne({ _id: old._id })) {
        const prior = await archives.findOne({ _id: `${source}:${old._id}` });
        if (!prior) throw new Error(`Category ID collision in ${source}: ${old._id}. Resolve before applying.`);
        knownCategories.add(String(old._id)); continue;
      }
      if (knownCategories.has(String(old._id))) throw new Error(`Duplicate source category ID: ${old._id}. Resolve before applying.`);
      knownCategories.add(String(old._id));
      if (old._portfolioVersion === 2) continue;
      const name = plain(old.name || old.categoryName || old.segmentName || old.title) || 'Untitled category';
      const products = (old.products || old.productsHandled || []).map(item => ({ _id: item?._id || new mongoose.Types.ObjectId(), name: plain(typeof item === 'string' ? item : item.name || item.productName) || 'Unnamed product', image: typeof item === 'object' ? item.image || item.productImage || '' : '' }));
      const slugSource = source !== 'productCategories' && slugSets.productCategories.has(old.slug) ? { ...old, slug: undefined } : old;
      const next = { _id: old._id, name, slug: slugFor('productCategories', slugSource, name), shortDescription: plain(old.shortDescription || old.description), thumbnailImage: old.thumbnailImage || old.categoryImage || old.image || '', bannerImage: old.bannerImage || '', products, relatedServices: (old.relatedServices || []).filter(value => serviceIds.has(String(value))), brochure: old.brochure || '', isPublished: old.isPublished ?? old.status === 'Published', createdAt: old.createdAt || new Date(), updatedAt: old.updatedAt || new Date(), __v: old.__v || 0, _portfolioVersion: 2 };
      if (next.isPublished && !next.thumbnailImage) { next.isPublished = false; report.downgraded++; }
      // Validate canonical values before recording a migration as ready.
      const { _portfolioVersion, ...canonical } = next; void _portfolioVersion;
      await new models.productCategories(canonical).validate();
      await write(source, categories, old, next); report.categories++;
    }
  }
  for await (const old of projects.find()) {
    if (old._portfolioVersion === 2) continue;
    const client = old.clientId ? await db.collection('clients').findOne({ _id: old.clientId }) : null;
    const title = plain(old.title || old.processingArea || old.name) || 'Untitled project';
    const linked = old.productCategories || old.relatedProductCategories || old.segments || (old.segmentId ? [old.segmentId] : []);
    const refs = linked.map(value => value?._id || value).filter(value => knownCategories.has(String(value)));
    if (refs.length !== linked.length) report.warnings.push(`Project ${old._id}: invalid category links archived and excluded.`);
    const additionalInformation = (old.additionalInformation || []).map(item => ({ ...item }));
    // Preserve old one-off details in the supported dynamic array, with the full document also archived.
    for (const [field, label] of Object.entries({ capacity: 'Capacity', machinery: 'Machinery', achievements: 'Achievements' })) if (old[field]) additionalInformation.push({ label, value: plain(Array.isArray(old[field]) ? old[field].join(', ') : old[field]) });
    const next = { _id: old._id, title, slug: slugFor('projects', old, title), clientName: plain(old.clientName || client?.clientName) || 'Unspecified client', brandName: plain(old.brandName), clientLogo: old.clientLogo || client?.clientLogo || '', location: plain(old.location || client?.cities?.join(', ')), productCategoryTitle: plain(old.productCategoryTitle), productCategories: refs, productsHandled: [].concat(old.productsHandled || old.productDetails || []).map(item => ({ name: plain(typeof item === 'string' ? item : item.name || item.productName), image: typeof item === 'object' && item ? item.image || item.productImage || '' : '' })), projectScope: strings(old.projectScope || old.scope || old.description), additionalInformation, thumbnailImage: old.thumbnailImage || old.projectImage || '', bannerImage: old.bannerImage || '', galleryImages: old.galleryImages || old.gallery || [], isFeatured: old.isFeatured ?? old.featuredOnHomepage ?? false, isPublished: old.isPublished ?? old.status === 'Published', createdAt: old.createdAt || new Date(), updatedAt: old.updatedAt || new Date(), __v: old.__v || 0, _portfolioVersion: 2 };
    if (next.isPublished && (!next.thumbnailImage || !refs.length || !next.projectScope.length || !old.clientName && !client?.clientName)) { next.isPublished = false; report.downgraded++; }
    const { _portfolioVersion, ...canonical } = next; void _portfolioVersion;
    await new models.projects(canonical).validate();
    await write('projects', projects, old, next); report.projects++;
  }
  for await (const old of db.collection('enquiries').find({ enquiryType: { $in: ['Segment', 'Segments'] } })) {
    if (old.referenceId && !knownCategories.has(String(old.referenceId))) {
      report.warnings.push(`Enquiry ${old._id}: unknown legacy reference retained for manual review.`); continue;
    }
    await write('enquiries', db.collection('enquiries'), old, { ...old, enquiryType: 'Product Portfolio' }); report.enquiries++;
  }
  // Complete validation and collision checks for every document before any writes.
  if (apply) for (const plan of plans) await commit(plan);
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Load the existing configuration, without rewriting credentials or environment files.
  loadEnvironment();
  const uri = getMongoUri();
  try {
    await mongoose.connect(uri, { autoIndex: false, autoCreate: false });
    console.log(JSON.stringify(await migratePortfolio(mongoose.connection.db, { apply: process.argv.includes('--apply') }), null, 2));
  } finally { await mongoose.disconnect(); }
}
