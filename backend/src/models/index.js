import { serviceFields, normalizeServiceSections } from './service.js';
import mongoose from 'mongoose';
const { Schema } = mongoose;
const text = (required = false, max = 500) => ({ type: String, trim: true, required, maxlength: max });
const rich = () => text(false, 100000);
const choice = (values, value) => ({ type: String, enum: values, default: value });
const ref = (model, required = false) => ({ type: Schema.Types.ObjectId, ref: model, required });
const image = () => ({ type: String, default: '', validate: { validator: v => !v || /^\/uploads\/[a-f0-9-]+\.(jpg|png|webp)$/.test(v), message: 'Choose an uploaded image.' } });
const order = { type: Number, default: 0, min: 0, max: 1000000 };
const published = () => choice(['Published', 'Draft'], 'Draft');
const seo = { metaTitle: text(false, 160), metaDescription: text(false, 320) };
const slug = { type: String, unique: true, lowercase: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, maxlength: 220 };
const email = { ...text(true, 254), lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ };
const mobile = { ...text(true, 30), match: /^\+?[0-9 ()-]{7,30}$/ };
const sub = fields => new Schema(fields, { _id: false, strict: 'throw' });
export const normalizeHandledProducts = values => Array.isArray(values) ? values.map(value => typeof value === 'string' ? { name: value, image: '' } : value) : values;
// Accept stored text-only rows without a destructive migration; new writes use name/image pairs.
const handledProducts = {
  type: [sub({ name: text(true), image: image() })],
  set: normalizeHandledProducts,
  validate: { validator: values => values.length <= 500, message: 'Maximum 500 handled products.' },
};
const schemas = {
  admins: ['Admin', { fullName: text(true), email: { ...text(true, 254), lowercase: true, unique: true, match: /^(?:[a-z0-9][a-z0-9_.-]{1,99}|[^\s@]+@[^\s@]+\.[^\s@]+)$/i }, passwordHash: { type: String, required: true, select: false }, tokenVersion: { type: Number, default: 0 } }],
  enquiries: ['Enquiry', { enquiryId: { type: String, unique: true, required: true }, fullName: text(true), companyName: text(), email, mobileNumber: mobile, enquiryType: choice(['General', 'Service', 'Product Portfolio', 'Project'], 'General'), referenceId: { type: Schema.Types.ObjectId, default: null }, message: text(true, 10000), status: choice(['New', 'Contacted', 'In Progress', 'Closed'], 'New'), adminRemarks: text(false, 10000) }],
  projects: ['Project', { title: text(true), slug, clientName: text(true), brandName: text(), clientLogo: image(), location: text(), productCategoryTitle: text(), productCategories: [ref('ProductCategory')], productsHandled: handledProducts, projectScope: [{ type: String, trim: true, maxlength: 2000 }], additionalInformation: [sub({ label: text(true), value: text(true, 2000) })], thumbnailImage: image(), bannerImage: image(), galleryImages: { type: [image()], validate: v => v.length <= 100 }, isFeatured: { type: Boolean, default: false }, isPublished: { type: Boolean, default: false } }],
  services: ['Service', { ...serviceFields(image, ref), slug }],
  productCategories: ['ProductCategory', { name: text(true), slug, shortDescription: text(false, 3000), thumbnailImage: image(), bannerImage: image(), products: { type: [new Schema({ name: text(true), image: image() }, { strict: 'throw' })], validate: v => v.length <= 500 }, relatedServices: [ref('Service')], brochure: { type: String, default: '', match: /^(?:|\/uploads\/[a-f0-9-]+\.pdf)$/ }, isPublished: { type: Boolean, default: false } }],
  clients: ['Client', { clientName: text(true), cities: [{ type: String, trim: true, maxlength: 200 }], country: text(true), clientLogo: image(), status: choice(['Completed', 'Ongoing', 'Hold'], 'Ongoing'), displayOrder: order, isVisible: { type: Boolean, default: true } }],
  teamMembers: ['TeamMember', { fullName: text(true), profileImage: image(), designation: text(true), memberType: choice(['founding_member', 'team_member'], 'team_member'), qualification: text(), experience: text(), biography: rich(), status: choice(['Active', 'Inactive'], 'Active') }],
  jobs: ['Job', { jobTitle: text(true), slug, department: text(true), location: text(true), employmentType: text(true), experienceRequired: text(), qualification: text(), jobDescription: rich(), status: choice(['Open', 'Closed', 'Draft'], 'Draft') }],
  jobApplications: ['JobApplication', { applicationId: { type: String, unique: true, required: true }, jobId: ref('Job', true), fullName: text(true), email, mobileNumber: mobile, experience: text(), resume: { type: String, required: true, match: /^[a-f0-9-]+\.pdf$/ }, message: text(false, 10000), status: choice(['New', 'Under Review', 'Shortlisted', 'Selected', 'Rejected'], 'New'), adminRemarks: text(false, 10000) }],
  blogs: ['Blog', { title: text(true), slug, categoryId: ref('BlogCategory', true), authorName: text(true), featuredImage: image(), shortDescription: text(false, 2000), content: rich(), publishDate: { type: Date, default: Date.now }, featuredOnHomepage: { type: Boolean, default: false }, status: published(), ...seo }],
  blogCategories: ['BlogCategory', { categoryName: text(true), slug, status: choice(['Active', 'Inactive'], 'Active') }],
};
export const models = {};
for (const [collection, [name, fields]] of Object.entries(schemas)) {
  const schema = new Schema(fields, { collection, timestamps: true, strict: 'throw', optimisticConcurrency: true });
  if (collection === 'services') {
    schema.pre('init', function (data) { data.sections = normalizeServiceSections(data.sections || [], String(data._id)); });
    schema.pre('validate', function () { if (this.status === 'Published' && !this.bannerImage) this.invalidate('bannerImage', 'A banner image is required before publishing.'); });
    schema.index({ status: 1, displayOrder: 1 });
  }
  if (collection === 'projects') schema.pre('init', function (data) { data.productsHandled = normalizeHandledProducts(data.productsHandled || []); });
  if (['productCategories', 'projects'].includes(collection)) {
    schema.index({ isPublished: 1, updatedAt: -1 });
    if (collection === 'projects') schema.index({ productCategories: 1, isPublished: 1 });
    schema.pre('validate', function () {
      if (!this.isPublished) return;
      if (!this.thumbnailImage) this.invalidate('thumbnailImage', 'A thumbnail image is required before publishing.');
      if (collection === 'projects') {
        if (!this.productCategories.length) this.invalidate('productCategories', 'Choose at least one Product Portfolio category before publishing.');
        if (!this.projectScope.length || this.projectScope.some(item => !item.trim())) this.invalidate('projectScope', 'Add a non-empty project scope before publishing.');
      }
    });
  }
  if (collection !== 'admins') schema.index({ createdAt: -1 });
  models[collection] = mongoose.model(name, schema);
}
export const editable = Object.fromEntries(Object.entries(schemas).filter(([key]) => key !== 'admins').map(([key, [, fields]]) => [key, Object.keys(fields).filter(field => !['entryCount', 'enquiryId', 'applicationId'].includes(field))]));
export const slugFields = { projects: 'title', services: 'serviceName', productCategories: 'name', jobs: 'jobTitle', blogs: 'title', blogCategories: 'categoryName' };
export const publicFilters = { projects: { isPublished: true }, services: { status: 'Published' }, productCategories: { isPublished: true }, clients: { isVisible: true }, teamMembers: { status: 'Active' }, jobs: { status: 'Open' }, blogs: { status: 'Published', publishDate: { $lte: new Date() } }, blogCategories: { status: 'Active' } };
