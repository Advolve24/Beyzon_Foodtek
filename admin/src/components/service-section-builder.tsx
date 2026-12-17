'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { api, titleOf, type Row, type Value } from '@/lib/data';
import sectionTypes from '../../../shared/service-sections.json';

type ImageControl = ComponentType<{ value: string; onChange: (value: string) => void; onBusy: (busy: boolean) => void }>;
type RichControl = ComponentType<{ value: string; onChange: (value: string) => void }>;
const list = (value: Value | undefined) => Array.isArray(value) ? value : [];
const rows = (value: Value | undefined) => list(value) as Row[];
const label = (value: string) => value.replace(/([A-Z])/g, ' $1').replace(/^./, char => char.toUpperCase());

function Actions({ index, count, move, remove, duplicate }: { index: number; count: number; move: (delta: number) => void; remove: () => void; duplicate?: () => void }) {
  return <div className="row-actions"><button type="button" aria-label="Move up" disabled={!index} onClick={() => move(-1)}><ArrowUp size={16} /></button><button type="button" aria-label="Move down" disabled={index === count - 1} onClick={() => move(1)}><ArrowDown size={16} /></button>{duplicate && <button type="button" aria-label="Duplicate" onClick={duplicate}><Copy size={16} /></button>}<button type="button" aria-label="Remove" onClick={remove}><Trash2 size={16} /></button></div>;
}
function reorder<T>(values: T[], index: number, delta: number) {
  const next = [...values]; [next[index], next[index + delta]] = [next[index + delta], next[index]]; return next;
}
function Bullets({ value, onChange }: { value?: Value; onChange: (value: Value) => void }) {
  const values = list(value);
  return <div className="repeater" aria-label="Bullet points">{values.map((item, index) => <div className="repeat-card" key={index}><label>Bullet point {index + 1}<textarea value={String(item)} onChange={event => onChange(values.map((old, i) => i === index ? event.target.value : old))} /></label><Actions index={index} count={values.length} move={delta => onChange(reorder(values, index, delta))} remove={() => onChange(values.filter((_, i) => i !== index))} duplicate={() => onChange([...values.slice(0, index + 1), item, ...values.slice(index + 1)])} /></div>)}<button type="button" className="secondary" onClick={() => onChange([...values, ''])}><Plus size={16} />Add bullet point</button></div>;
}
function References({ resource, value, onChange, excludeId, overrides }: { resource: string; value?: Value; onChange: (value: Value) => void; excludeId?: string; overrides?: boolean }) {
  const [items, setItems] = useState<Row[]>([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [pending, setPending] = useState(true);
  useEffect(() => {
    let active = true;
    (async () => {
      const all: Row[] = []; let page = 1; let pages = 1;
      do { const result = await api(`admin/${resource}?limit=100&page=${page++}`); all.push(...result.data); pages = result.pagination.pages; } while (page <= pages);
      if (active) setItems(all.filter(item => String(item._id) !== excludeId));
    })().catch(error => { if (active) setError(error.message); }).finally(() => { if (active) setPending(false); });
    return () => { active = false; };
  }, [resource, excludeId]);
  const selected = list(value);
  const idOf = (item: Value) => String(overrides ? (item as Row).portfolio : item);
  return <div className="reference-list"><input aria-label={`Search ${resource}`} placeholder="Search existing records" value={search} onChange={event => setSearch(event.target.value)} />
    <div>{items.filter(item => titleOf(item).toLowerCase().includes(search.toLowerCase())).map(item => <label key={String(item._id)}><input type="checkbox" checked={selected.some(value => idOf(value) === String(item._id))} onChange={event => onChange(event.target.checked ? [...selected, overrides ? { portfolio: item._id, descriptionOverride: '' } : item._id] : selected.filter(value => idOf(value) !== String(item._id)))} />{titleOf(item)}{item.status === 'Draft' || item.isPublished === false ? ' (Draft)' : ''}</label>)}</div>
    {pending && <small role="status">Loading records…</small>}{error && <p role="alert">{error}</p>}
    {selected.map((item, index) => <div className="repeat-card" key={idOf(item)}><strong>{titleOf(items.find(record => String(record._id) === idOf(item)) || { title: 'Unavailable reference' })}</strong><Actions index={index} count={selected.length} move={delta => onChange(reorder(selected, index, delta))} remove={() => onChange(selected.filter((_, i) => i !== index))} />{overrides && <label>Description override (optional)<textarea value={String((item as Row).descriptionOverride || '')} onChange={event => onChange(selected.map((old, i) => i === index ? { ...(old as Row), descriptionOverride: event.target.value } : old))} /></label>}</div>)}
  </div>;
}
export default function ServiceSectionBuilder({ value, onChange, onBusy, currentId, ImageField, RichField }: { value?: Value; onChange: (value: Value) => void; onBusy: (busy: boolean) => void; currentId?: string; ImageField: ImageControl; RichField: RichControl }) {
  const sections = rows(value);
  const [type, setType] = useState<keyof typeof sectionTypes>('serviceScope');
  const setSection = (index: number, section: Row) => onChange(sections.map((old, i) => i === index ? section : old));
  return <div className="repeater" aria-label="Service section builder">{sections.map((section, index) => {
    const config = sectionTypes[section.type as keyof typeof sectionTypes];
    if (!config) return <p role="alert" key={String(section.id || index)}>Unsupported section type. Existing values have been preserved.</p>;
    const set = (key: string, value: Value) => setSection(index, { ...section, [key]: value });
    const repeat = (key: 'items' | 'categories' | 'steps') => {
      const values = rows(section[key]);
      return <div className="repeater">{values.map((item, itemIndex) => {
        const change = (field: string, value: Value) => set(key, values.map((old, i) => i === itemIndex ? { ...item, [field]: value } : old));
        return <div className="repeat-card" key={itemIndex}><div className="repeat-heading"><strong>{key === 'steps' ? 'Step' : key === 'categories' ? 'Category' : 'Scope item'} {itemIndex + 1}</strong><Actions index={itemIndex} count={values.length} move={delta => set(key, reorder(values, itemIndex, delta))} remove={() => set(key, values.filter((_, i) => i !== itemIndex))} duplicate={() => set(key, [...values.slice(0, itemIndex + 1), structuredClone(item), ...values.slice(itemIndex + 1)])} /></div><label>Title<input value={String(item.title || '')} onChange={event => change('title', event.target.value)} /></label><label>Description<textarea value={String(item.description || '')} onChange={event => change('description', event.target.value)} /></label>{key !== 'steps' && <div className="field"><span>Image (optional)</span><ImageField value={String(item.image || '')} onChange={value => change('image', value)} onBusy={onBusy} /></div>}{key === 'categories' && <Bullets value={item.bulletPoints} onChange={value => change('bulletPoints', value)} />}</div>;
      })}<button type="button" className="secondary" onClick={() => set(key, [...values, { title: '', description: '', ...(key === 'categories' ? { bulletPoints: [] } : {}) }])}><Plus size={16} />Add {key === 'steps' ? 'step' : key === 'categories' ? 'category' : 'scope item'}</button></div>;
    };
    return <section className="repeat-card" key={String(section.id)} data-service-section={section.type} aria-label={`${config.label} section ${index + 1}`}><div className="repeat-heading"><strong>{index + 1}. {config.label}</strong><Actions index={index} count={sections.length} move={delta => onChange(reorder(sections, index, delta))} remove={() => onChange(sections.filter((_, i) => i !== index))} duplicate={() => onChange([...sections.slice(0, index + 1), { ...structuredClone(section), id: crypto.randomUUID() }, ...sections.slice(index + 1)])} /></div>
      <label className="check-label"><input type="checkbox" checked={section.visible !== false} onChange={event => set('visible', event.target.checked)} />Visible on website</label>
      <label>Layout style<select value={String(section.layout)} onChange={event => set('layout', event.target.value)}>{config.layouts.map(layout => <option key={layout} value={layout}>{label(layout)}</option>)}</select></label>
      <label>Heading<input value={String(section.heading || '')} onChange={event => set('heading', event.target.value)} /></label>
      {section.type !== 'supportingServices' && <div className="field"><span>Description</span><RichField value={String(section.description || '')} onChange={value => set('description', value)} /></div>}
      {['serviceScope', 'contentList', 'integratedApproach', 'bottomCTA'].includes(String(section.type)) && <div className="field"><span>{section.type === 'bottomCTA' ? 'Background image (optional)' : 'Section image (optional)'}</span><ImageField value={String(section[section.type === 'bottomCTA' ? 'backgroundImage' : 'image'] || '')} onChange={value => set(section.type === 'bottomCTA' ? 'backgroundImage' : 'image', value)} onBusy={onBusy} /></div>}
      {section.type === 'serviceScope' && <>{section.scopeHeading && <label>Existing scope heading<input value={String(section.scopeHeading)} onChange={event => set('scopeHeading', event.target.value)} /></label>}{repeat('items')}</>}
      {section.type === 'contentList' && <Bullets value={section.bulletPoints} onChange={value => set('bulletPoints', value)} />}
      {section.type === 'categorisedContent' && repeat('categories')}
      {section.type === 'processJourney' && repeat('steps')}
      {section.type === 'productPortfolio' && <References resource="productCategories" value={section.portfolioItems} onChange={value => set('portfolioItems', value)} overrides />}
      {section.type === 'supportingServices' && <References resource="services" value={section.relatedServices} onChange={value => set('relatedServices', value)} excludeId={currentId} />}
      {section.type === 'bottomCTA' && <label>Button text<input value={String(section.buttonText || '')} onChange={event => set('buttonText', event.target.value)} /></label>}
    </section>;
  })}<div className="repeater-add"><select aria-label="New section type" value={type} onChange={event => setType(event.target.value as keyof typeof sectionTypes)}>{Object.entries(sectionTypes).map(([type, config]) => <option value={type} key={type}>{config.label}</option>)}</select><button type="button" className="secondary" onClick={() => onChange([...sections, { id: crypto.randomUUID(), type, layout: sectionTypes[type].layouts[0], visible: true, heading: '', description: '' }])}><Plus size={16} />Add section</button></div></div>;
}
