import mongoose from 'mongoose';
import { createHash, randomUUID } from 'node:crypto';
import sectionTypes from '../../../shared/service-sections.json' with { type: 'json' };

export { sectionTypes };
const aliases = { scope: 'serviceScope', approach: 'integratedApproach', journey: 'processJourney', supporting: 'supportingServices', cta: 'bottomCTA' };
export function normalizeServiceSections(sections = [], serviceId = '') {
  if (!Array.isArray(sections)) return sections;
  return sections.map((value, index) => {
    const section = value?.toObject ? value.toObject() : value;
    if (!section || typeof section !== 'object') return section;
    const type = aliases[section.type] || section.type;
    const legacy = Boolean(aliases[section.type]);
    return {
      ...section, type,
      id: section.id || createHash('sha256').update(`${serviceId}:${index}:${JSON.stringify(section)}`).digest('hex').slice(0, 24),
      layout: section.layout || sectionTypes[type]?.layouts[0],
      visible: section.visible ?? !section.hidden,
      ...(legacy && type === 'integratedApproach' && !section.image ? { image: section.backgroundImage || '' } : {}),
      ...(legacy && type === 'processJourney' ? { steps: (section.steps || []).map(step => ({ ...step, title: step.title || step.name || '' })) } : {}),
    };
  });
}
export function serviceFields(image, ref) {
  const { Schema } = mongoose;
  const text = (required = false) => ({ type: String, trim: true, required });
  const sub = fields => new Schema(fields, { _id: false, strict: 'throw' });
  const section = sub({
    id: { type: String, required: true, default: randomUUID },
    type: { type: String, required: true, enum: Object.keys(sectionTypes) },
    layout: { type: String, required: true, validate: { validator(value) { return sectionTypes[this.type]?.layouts.includes(value); }, message: 'Choose a layout compatible with this section type.' } },
    visible: { type: Boolean, default: true },
    heading: text(), description: text(), image: image(), backgroundImage: image(), buttonText: text(),
    items: [sub({ title: text(), description: text(), image: image(), icon: text() })],
    bulletPoints: [String],
    categories: [sub({ title: text(), description: text(), image: image(), bulletPoints: [String] })],
    steps: [sub({ title: text(), description: text(), name: text(), icon: text() })],
    portfolioItems: [sub({ portfolio: ref('ProductCategory', true), descriptionOverride: text() })],
    relatedServices: [ref('Service')],
    // Retain legacy values until an explicit, backed-up migration is applied.
    hidden: Boolean, scopeHeading: text(),
  });
  return {
    serviceName: text(true), bannerHeading: text(), subtitle: text(), thumbnailImage: image(), bannerImage: image(),
    introduction: text(), ctaButtonText: text(), displayOrder: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['Draft', 'Published'], default: 'Draft' },
    sections: { type: [section], set: normalizeServiceSections, validate: { validator: values => new Set(values.map(value => value.id)).size === values.length, message: 'Section IDs must be unique within a service.' } },
    metaTitle: text(), metaDescription: text(), primarySeoKeyword: text(),
    secondaryKeywords: { type: [String], set: values => Array.isArray(values) ? values.map(value => typeof value === 'string' ? value.trim() : value).filter(Boolean) : values },
  };
}
