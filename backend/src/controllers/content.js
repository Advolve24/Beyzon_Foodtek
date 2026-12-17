import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { access } from 'node:fs/promises';
import path from 'node:path';
import sanitizeHtml from 'sanitize-html';
import { models, editable, slugFields, publicFilters, normalizeHandledProducts } from '../models/index.js';
import { normalizeServiceSections } from '../models/service.js';
import { ApiError } from '../middleware/security.js';
import { privateDirectory, imageDirectory } from '../middleware/uploads.js';
const id = value => { if (!mongoose.isValidObjectId(value)) throw new ApiError(400, 'Invalid record ID.'); return value; };
const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const richFields = new Set(['content', 'introduction', 'description', 'descriptionOverride', 'biography', 'jobDescription']);
function sanitize(data) {
  for (const [key, value] of Object.entries(data)) {
    if (richFields.has(key) && typeof value === 'string') data[key] = sanitizeHtml(value, { allowedTags: ['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'a'], allowedAttributes: { a: ['href', 'title'] }, allowedSchemes: ['http', 'https', 'mailto'] });
    else if (Array.isArray(value)) { for (const item of value) if (item && typeof item === 'object') sanitize(item); }
    else if (value && Object.getPrototypeOf(value) === Object.prototype) sanitize(value);
  }
  return data;
}
export function resource(req, res, next) { req.model = models[req.params.resource]; if (!req.model || !editable[req.params.resource]) return next(new ApiError(404, 'Module not found.')); next(); }
export async function references(key, data, isPublic = false) {
  const check = async (collection, values) => {
    const ids = [...new Set([values].flat().filter(Boolean).map(String))];
    ids.forEach(id);
    const filter = { _id: { $in: ids } };
    if (isPublic && publicFilters[collection]) Object.assign(filter, publicFilters[collection]);
    if (await models[collection].countDocuments(filter) !== ids.length) throw new ApiError(400, `Choose existing ${collection} records.`);
  };
  if (key === 'projects') await check('productCategories', data.productCategories);
  if (key === 'productCategories') await check('services', data.relatedServices);
  if (key === 'services') {
    const sections = data.sections || [];
    const services = sections.flatMap(section => section.relatedServices || []);
    if (services.some(value => String(value) === String(data._id))) throw new ApiError(400, 'Supporting services must exclude the current service.');
    await check('services', services);
    await check('productCategories', sections.flatMap(section => (section.portfolioItems || []).map(item => item.portfolio)));
  }
  if (key === 'blogs') await check('blogCategories', data.categoryId);
  if (key === 'jobApplications') await check('jobs', data.jobId);
  if (key === 'enquiries') {
    const target = { Service: 'services', 'Product Portfolio': 'productCategories', Project: 'projects' }[data.enquiryType];
    if (data.referenceId && !target) throw new ApiError(400, 'General enquiries cannot have a reference.');
    if (target && data.referenceId) await check(target, data.referenceId);
  }
}
async function validateFiles(data) {
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string' && (key === 'resume' || key === 'brochure' || /Image$|Logo$/.test(key) || key === 'image' || key === 'backgroundImage')) {
      if (!value) continue;
      const filename = key === 'resume' ? value : value.replace('/uploads/', '');
      if (!/^[a-f0-9-]+\.(pdf|jpg|png|webp)$/.test(filename)) throw new ApiError(400, 'Use a valid uploaded file.');
      try { await access(path.join(key === 'resume' ? privateDirectory : imageDirectory, filename)); } catch { throw new ApiError(400, 'Uploaded file does not exist.'); }
    } else if (Array.isArray(value)) {
      for (const item of value) { if (typeof item === 'object' && item) await validateFiles(item); else if (key === 'gallery' || key === 'galleryImages') await validateFiles({ image: item }); }
    }
  }
}
function filterFor(req, pub) {
  const key = req.params.resource;
  const filter = pub ? { ...publicFilters[key] } : {};
  if (pub && key === 'blogs') filter.publishDate = { $lte: new Date() };
  if (['projects', 'productCategories'].includes(key)) {
    const status = req.query.isPublished ?? req.query.status;
    if (!pub && status !== undefined && status !== '') {
      if (!['true', 'false', 'Published', 'Draft'].includes(String(status))) throw new ApiError(400, 'Invalid publication status.');
      filter.isPublished = ['true', 'Published'].includes(String(status));
    }
    if (key === 'projects' && req.query.category) filter.productCategories = id(String(req.query.category));
    if (key === 'projects' && (req.query.isFeatured === 'true' || req.query.featuredOnHomepage === 'true')) filter.isFeatured = true;
  } else if (req.query.status && !pub) filter.status = String(req.query.status);
  for (const field of ['enquiryType', 'memberType', 'jobId', 'categoryId']) if (req.query[field] && editable[key].includes(field)) filter[field] = String(req.query[field]);
  if (req.query.featuredOnHomepage === 'true' && editable[key].includes('featuredOnHomepage')) filter.featuredOnHomepage = true;
  if (req.query.from || req.query.to) { filter.createdAt = {}; for (const [q, op] of [['from', '$gte'], ['to', '$lte']]) if (req.query[q]) { const date = new Date(String(req.query[q])); if (Number.isNaN(+date)) throw new ApiError(400, 'Invalid date filter.'); filter.createdAt[op] = date; } }
  if (req.query.search) {
    const fields = editable[key].filter(field => req.model.schema.path(field)?.instance === 'String' && !/Image|Logo|resume|content|description/i.test(field));
    if (key === 'enquiries') fields.push('enquiryId');
    if (key === 'jobApplications') fields.push('applicationId');
    filter.$or = fields.map(field => ({ [field]: { $regex: escape(String(req.query.search).slice(0, 200)), $options: 'i' } }));
  }
  return filter;
}
export async function hydrate(key, records, pub = false) {
  for (const row of records) {
    delete row._portfolioVersion;
    delete row._serviceVersion;
    sanitize(row);
    if (['projects', 'productCategories'].includes(key)) {
      row.bannerImage = row.bannerImage || row.thumbnailImage || '';
    }
    if (key === 'projects') {
      row.productsHandled = normalizeHandledProducts(row.productsHandled || []);
      row.categoryDetails = await models.productCategories.find({ _id: { $in: row.productCategories || [] }, ...(pub ? { isPublished: true } : {}) }).select('name slug thumbnailImage products isPublished').lean();
    }
    if (key === 'productCategories' && pub) {
      row.services = await models.services.find({ _id: { $in: row.relatedServices || [] }, status: 'Published' }).select('serviceName slug subtitle thumbnailImage').lean();
    }
    if (key === 'jobs') row.applicantCount = await models.jobApplications.countDocuments({ jobId: row._id });
    if (key === 'jobApplications') { row.job = await models.jobs.findById(row.jobId).select('jobTitle').lean(); delete row.resume; row.resumeUrl = `/api/admin/jobApplications/${row._id}/resume`; }
    if (key === 'blogs') row.category = await models.blogCategories.findOne({ _id: row.categoryId, ...(pub ? { status: 'Active' } : {}) }).lean();
    if (key === 'services') {
      row.sections = normalizeServiceSections(row.sections || [], String(row._id));
      if (pub) {
        row.sections = row.sections.filter(section => section.visible);
        const serviceIds = row.sections.flatMap(section => section.relatedServices || []);
        const portfolioIds = row.sections.flatMap(section => (section.portfolioItems || []).map(item => item.portfolio));
        const [services, portfolios] = await Promise.all([
          models.services.find({ _id: { $in: serviceIds, $ne: row._id }, status: 'Published' }).select('serviceName slug thumbnailImage subtitle').lean(),
          models.productCategories.find({ _id: { $in: portfolioIds }, isPublished: true }).select('name slug thumbnailImage bannerImage shortDescription products').lean(),
        ]);
        const serviceMap = new Map(services.map(item => [String(item._id), item]));
        const portfolioMap = new Map(portfolios.map(item => [String(item._id), item]));
        for (const section of row.sections) {
          section.services = (section.relatedServices || []).map(value => serviceMap.get(String(value))).filter(Boolean);
          section.portfolios = (section.portfolioItems || []).map(value => {
            const item = portfolioMap.get(String(value.portfolio));
            return item ? { ...item, ...sanitize({ description: value.descriptionOverride || item.shortDescription || '' }) } : null;
          }).filter(Boolean);
        }
      }
    }
  }
  return records;
}
export const list = (pub = false) => async (req, res) => {
  if (pub && !publicFilters[req.params.resource]) throw new ApiError(404, 'Module not found.');
  const key = req.params.resource;
  const page = Number(req.query.page || 1); const limit = Number(req.query.limit || 12);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000000 || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new ApiError(400, 'Use a positive page and a limit between 1 and 100.');
  const filter = filterFor(req, pub);
  const total = await req.model.countDocuments(filter);
  const data = await req.model.find(filter).sort({ ...(['projects', 'productCategories'].includes(key) ? { updatedAt: -1 } : {}), ...(editable[key].includes('displayOrder') ? { displayOrder: 1 } : {}), createdAt: -1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean();
  res.json({ data: await hydrate(key, data, pub), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
};
export const detail = (pub = false) => async (req, res) => {
  const key = req.params.resource;
  if (pub && !publicFilters[key]) throw new ApiError(404, 'Module not found.');
  const query = pub ? { ...publicFilters[key], ...(key === 'blogs' ? { publishDate: { $lte: new Date() } } : {}) } : {};
  // A valid 24-character hexadecimal slug must still resolve as a service slug.
  const bySlug = pub && key === 'services' ? await req.model.findOne({ ...query, slug: req.params.id }).lean() : null;
  Object.assign(query, mongoose.isValidObjectId(req.params.id) ? { _id: req.params.id } : pub && slugFields[key] ? { slug: req.params.id } : { _id: id(req.params.id) });
  const record = bySlug || await req.model.findOne(query).lean();
  if (!record) throw new ApiError(404, 'Record not found.');
  const data = (await hydrate(key, [record], pub))[0];
  if (key === 'projects') {
    data.relatedProjects = await models.projects.find({ _id: { $ne: record._id }, productCategories: { $in: record.productCategories || [] }, isPublished: true }).sort({ isFeatured: -1, updatedAt: -1, _id: 1 }).limit(6).select('title slug clientName thumbnailImage bannerImage productCategories').lean();
    for (const project of data.relatedProjects) project.bannerImage = project.bannerImage || project.thumbnailImage || '';
  }
  res.json({ data });
};
export const save = (create = false, pub = false) => async (req, res) => {
  const key = req.params.resource;
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) throw new ApiError(400, 'Expected an object.');
  const allowed = pub ? { enquiries: ['fullName', 'companyName', 'email', 'mobileNumber', 'enquiryType', 'referenceId', 'message'], jobApplications: ['jobId', 'fullName', 'email', 'mobileNumber', 'experience', 'resume', 'message'] }[key] : editable[key];
  if (!allowed) throw new ApiError(404, 'Module not found.');
  const data = {};
  for (const [field, value] of Object.entries(req.body)) { if (!allowed.includes(field)) throw new ApiError(400, `Unknown or read-only field: ${field}`); data[field] = value; }
  if (pub && key === 'jobApplications' && !(await models.jobs.exists({ _id: id(data.jobId), status: 'Open' }))) throw new ApiError(400, 'This job is no longer open.');
  const record = create ? new req.model() : await req.model.findById(id(req.params.id));
  if (!record) throw new ApiError(404, 'Record not found.');
  if (key === 'services' && !(data.bannerImage ?? record.bannerImage)) throw new ApiError(400, 'A banner image is required.');
  if (slugFields[key] && (create || data.slug !== undefined)) {
    const base = String(data.slug || data[slugFields[key]] || record[slugFields[key]] || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180) || 'entry';
    let candidate = base; let count = 2;
    while (await req.model.exists({ slug: candidate, _id: { $ne: record._id } })) candidate = `${base}-${count++}`;
    data.slug = candidate;
  }
  if (create && key === 'enquiries') data.enquiryId = `EQ-${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
  if (create && key === 'jobApplications') data.applicationId = `APP-${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
  record.set(sanitize(data));
  await record.validate();
  await references(key, record.toObject(), pub);
  await validateFiles(record.toObject());
  if (key === 'jobApplications') {
    const used = await models.jobApplications.exists({ resume: record.resume, _id: { $ne: record._id } });
    if (used) throw new ApiError(409, 'This resume has already been submitted. Upload a new copy.');
  }
  await record.save();
  const result = pub ? { _id: record._id, enquiryId: record.enquiryId, applicationId: record.applicationId } : (await hydrate(key, [record.toObject()]))[0];
  res.status(create ? 201 : 200).json({ data: result });
};
export async function remove(req, res) {
  const key = req.params.resource; const target = id(req.params.id);
  const relationships = {
    clients: [['projects', 'clientId']], services: [['productCategories', 'relatedServices'], ['projects', 'relatedServices'], ['services', 'sections.relatedServices']],
    productCategories: [['projects', 'productCategories'], ['projects', 'relatedProductCategories'], ['services', 'sections.portfolioItems.portfolio']], jobs: [['jobApplications', 'jobId']], blogCategories: [['blogs', 'categoryId']],
  };
  for (const [collection, field] of relationships[key] || []) if (await models[collection].exists({ [field]: target })) throw new ApiError(409, `This record is used by ${collection}. Remove its references first.`);
  const type = { services: 'Service', productCategories: 'Product Portfolio', projects: 'Project' }[key];
  if (type && await models.enquiries.exists({ enquiryType: type, referenceId: target })) throw new ApiError(409, 'This record is referenced by an enquiry.');
  if (!await req.model.findByIdAndDelete(target)) throw new ApiError(404, 'Record not found.');
  res.status(204).end();
}
export async function dashboard(req, res) {
  const counts = Object.fromEntries(await Promise.all(Object.entries(models).filter(([key]) => key !== 'admins' && key !== 'blogCategories').map(async ([key, model]) => [key, await model.countDocuments()])));
  counts.newEnquiries = await models.enquiries.countDocuments({ status: 'New' });
  counts.openJobs = await models.jobs.countDocuments({ status: 'Open' });
  counts.publishedBlogs = await models.blogs.countDocuments({ status: 'Published', publishDate: { $lte: new Date() } });
  counts.productsHandled = (await models.productCategories.aggregate([{ $project: { count: { $size: { $ifNull: ['$products', []] } } } }, { $group: { _id: null, total: { $sum: '$count' } } }]))[0]?.total || 0;
  counts.publishedCategories = await models.productCategories.countDocuments({ isPublished: true });
  counts.draftCategories = await models.productCategories.countDocuments({ isPublished: false });
  counts.publishedProjects = await models.projects.countDocuments({ isPublished: true });
  counts.draftProjects = await models.projects.countDocuments({ isPublished: false });
  counts.featuredProjects = await models.projects.countDocuments({ isFeatured: true });
  res.json({ counts, recentEnquiries: await models.enquiries.find().sort({ createdAt: -1 }).limit(5).lean(), projects: await hydrate('projects', await models.projects.find({ isPublished: true }).sort({ isFeatured: -1, updatedAt: -1 }).limit(3).lean()), jobs: await hydrate('jobs', await models.jobs.find({ status: 'Open' }).sort({ createdAt: -1 }).limit(5).lean()) });
}
export async function csv(req, res) {
  const rows = await models.enquiries.find(filterFor(req, false)).sort({ createdAt: -1 }).lean();
  const fields = ['enquiryId', ...editable.enquiries, 'createdAt', 'updatedAt'];
  const cell = value => { let str = String(value ?? ''); if (/^[\s]*[=+@\-\t\r]/.test(str)) str = "'" + str; return '"' + str.replace(/"/g, '""') + '"'; };
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="enquiries.csv"' }).send('\ufeff' + [fields.map(cell).join(','), ...rows.map(row => fields.map(field => cell(row[field])).join(','))].join('\r\n'));
}
