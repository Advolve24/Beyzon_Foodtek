'use client';
import Image from 'next/image';
import ServiceSectionBuilder from './service-section-builder';
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Bold, Eye, Italic, List, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { api, asset, definitions, titleOf, type Field, type Row, type Value } from '@/lib/data';

export function Dialog({ title, children, close }: { title: string; children: React.ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const node = dialog.current; node?.showModal(); return () => node?.close(); }, []);
  return <dialog ref={dialog} onCancel={close} className="modal"><header><h2>{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" onClick={close}><X size={20} /></button></header>{children}</dialog>;
}
function PageForm({ title, children }: { title: string; children: React.ReactNode; close: () => void }) {
  return <section className="panel record-page" aria-label={title}>{children}</section>;
}
function RichEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const editor = useRef<HTMLDivElement>(null);
  const initialValue = useRef(value);
  useEffect(() => { if (editor.current) editor.current.innerHTML = initialValue.current; }, []); // Initial content only; input owns its selection.
  return <div className="rich-editor"><div className="rich-toolbar">{[['bold', Bold], ['italic', Italic], ['insertUnorderedList', List]].map(([command, Icon]) => { const Component = Icon as typeof Bold; return <button key={String(command)} type="button" aria-label={String(command)} onMouseDown={event => event.preventDefault()} onClick={() => { editor.current?.focus(); document.execCommand(String(command)); if (editor.current) onChange(editor.current.innerHTML); }}><Component size={16} /></button>; })}</div><div ref={editor} contentEditable suppressContentEditableWarning role="textbox" aria-label="Rich text content" aria-multiline onInput={event => onChange(event.currentTarget.innerHTML)} onPaste={event => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData.getData('text/plain')); }} /></div>;
}
async function uploadFile(file: File, kind: 'image' | 'resume' | 'brochure' = 'image') {
  if (file.size > (kind === 'image' ? 5 : 10) * 1024 * 1024) throw new Error(`Maximum file size is ${kind === 'image' ? 5 : 10} MB.`);
  const body = new FormData(); body.append('file', file);
  const result = await api(`admin/uploads/${kind}`, { method: 'POST', body });
  return kind === 'resume' ? result.filename : result.url;
}
function UploadField({ value, onChange, resume = false, brochure = false, onBusy }: { value: string; onChange: (value: string) => void; resume?: boolean; brochure?: boolean; onBusy: (busy: boolean) => void }) {
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function upload(file?: File) {
    if (!file) return; setBusy(true); onBusy(true); setError('');
    try {
      onChange(await uploadFile(file, resume ? 'resume' : brochure ? 'brochure' : 'image'));
    } catch (error) { setError((error as Error).message); } finally { setBusy(false); onBusy(false); }
  }
  return <div className="upload-field">{value && !resume && !brochure && <Image unoptimized width={800} height={600} className="upload-preview" src={asset(value)} alt="Upload preview" />}<label className="upload-button"><Upload size={17} />{busy ? 'Uploading…' : value ? 'Replace file' : `Upload ${resume ? 'PDF resume' : brochure ? 'PDF brochure' : 'image'}`}<input type="file" accept={resume || brochure ? 'application/pdf' : 'image/jpeg,image/png,image/webp'} disabled={busy} onChange={event => upload(event.target.files?.[0])} /></label>{value && brochure && <a className="secondary" href={asset(value)} target="_blank" rel="noreferrer">Download brochure</a>}<small>{resume || brochure ? value ? 'PDF uploaded' : 'PDF, up to 10 MB' : 'JPG, PNG or WebP, up to 5 MB'}</small>{value && <button type="button" className="text-button" onClick={() => onChange('')}>Remove</button>}{error && <p role="alert" className="form-error">{error}</p>}</div>;
}
export function Reference({ field, value, onChange, id }: { field: Field; value: Value | undefined; onChange: (value: Value) => void; id?: string }) {
  const [pending, setPending] = useState(true);
  const [items, setItems] = useState<Row[]>([]); const [search, setSearch] = useState(''); const [error, setError] = useState('');
  const multiple = field.type === 'multiReference';
  useEffect(() => {
    let active = true;
    if (!field.resource || field.resource === 'dynamic') return;
    // Page through the directory so an existing reference is never silently omitted.
    (async () => { const all: Row[] = []; let page = 1; let pages = 1; do { const result = await api(`admin/${field.resource}?limit=100&page=${page++}`); all.push(...result.data); pages = result.pagination.pages; } while (page <= pages); if (active) setItems(all); })().catch(error => { if (active) setError(error.message); }).finally(() => { if (active) setPending(false); });
    return () => { active = false; };
  }, [field.resource]);
  if (multiple) return <div className="reference-list"><input aria-label={`Search ${field.label}`} placeholder="Find records…" value={search} onChange={event => setSearch(event.target.value)} /><div>{items.filter(item => titleOf(item).toLowerCase().includes(search.toLowerCase())).map(item => <label key={String(item._id)}><input type="checkbox" checked={Array.isArray(value) && value.includes(item._id)} onChange={event => onChange(event.target.checked ? [...(Array.isArray(value) ? value : []), item._id] : (Array.isArray(value) ? value : []).filter(id => id !== item._id))} />{titleOf(item)}</label>)}</div>{pending ? <small role="status">Loading options...</small> : !items.length && !error ? <small>No records available.</small> : null}{error && <small role="alert">{error}</small>}</div>;
  return <><select id={id} aria-label={field.label} required={field.required} value={String(value || '')} onChange={event => onChange(event.target.value || null)}><option value="">{pending ? 'Loading options...' : `Choose ${field.label.toLowerCase()}`}</option>{items.map(item => <option key={String(item._id)} value={String(item._id)}>{titleOf(item)}</option>)}</select>{error && <small role="alert">{error}</small>}</>;
}
const sectionLayouts: Record<string, string> = { scope: 'Service Scope', approach: 'Integrated Approach', journey: 'Project Journey', supporting: 'Supporting Services', cta: 'Bottom CTA' };
function ProductTable({ value, onChange, onBusy, readOnly }: { value: Value | undefined; onChange: (value: Value) => void; onBusy: (busy: boolean) => void; readOnly?: boolean }) {
  const rows = (Array.isArray(value) ? value : []) as Row[];
  const panelId = useId();
  const [active, setActive] = useState<{ index: number; mode: 'view' | 'edit' | 'delete' } | null>(null);
  const toggle = (index: number, mode: 'view' | 'edit' | 'delete') => setActive(current => current?.index === index && current.mode === mode ? null : { index, mode });
  const update = (index: number, key: string, value: Value) => onChange(rows.map((row, i) => i === index ? { ...row, [key]: value } : row));
  function move(index: number, delta: number) {
    const next = [...rows];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    onChange(next);
    setActive(current => current ? { ...current, index: current.index === index ? index + delta : current.index === index + delta ? index : current.index } : null);
  }
  return <div className="product-repeater">
    <div className="table-scroll product-table"><table aria-label="Products"><thead><tr><th scope="col">#</th><th scope="col">Image</th><th scope="col">Product name</th><th scope="col" className="actions-heading">Actions</th></tr></thead><tbody>
      {!rows.length && <tr><td colSpan={4} className="empty">No products added.</td></tr>}
      {rows.map((row, index) => {
        const name = String(row.name || `Product ${index + 1}`);
        const expanded = readOnly || active?.index === index;
        const mode = readOnly ? 'view' : active?.mode;
        return <Fragment key={index}><tr><td>{index + 1}</td><td>{row.image ? <Image unoptimized width={42} height={33} className="table-thumb" src={asset(row.image)} alt={name} /> : <small>No image</small>}</td><td><span title={name}>{name}</span></td><td><div className="row-actions">
          <button type="button" className="icon-button" aria-label={`Move ${name} up`} disabled={!index} onClick={() => move(index, -1)}><ArrowUp size={16} /></button>
          <button type="button" className="icon-button" aria-label={`Move ${name} down`} disabled={index === rows.length - 1} onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
          {([['view', Eye, 'View'], ['edit', Pencil, 'Edit'], ['delete', Trash2, 'Delete']] as const).map(([action, Icon, label]) => <button type="button" key={action} className="icon-button" aria-label={`${label} ${name}`} title={label} aria-expanded={expanded && mode === action} aria-controls={`${panelId}-${index}-${action}`} onClick={() => toggle(index, action)}><Icon size={16} /></button>)}
        </div></td></tr>
          <tr hidden={!expanded} className="product-detail-row"><td colSpan={4}>
            <div hidden={!expanded || mode !== 'view'} id={`${panelId}-${index}-view`} className="product-details" role="region" aria-label={`View ${name}`}>
              <strong>{name}</strong>{row.image ? <Image unoptimized width={800} height={600} className="upload-preview" src={asset(row.image)} alt={name} /> : <small>No image uploaded.</small>}
              {!readOnly && <button type="button" className="secondary" onClick={() => setActive(null)}>Close</button>}
            </div>
            <div hidden={!expanded || mode !== 'edit'} id={`${panelId}-${index}-edit`} className="product-details" role="region" aria-label={`Edit ${name}`}>
              <label>Product name<input value={String(row.name || '')} required onChange={event => update(index, 'name', event.target.value)} onInvalid={event => { event.preventDefault(); const input = event.currentTarget; setActive({ index, mode: 'edit' }); toast.error('Product name is required.'); requestAnimationFrame(() => input.focus()); }} /></label>
              <UploadField value={String(row.image || '')} onChange={value => update(index, 'image', value)} onBusy={onBusy} />
              <button type="button" className="secondary" onClick={() => setActive(null)}>Done</button>
            </div>
            <div hidden={!expanded || mode !== 'delete'} id={`${panelId}-${index}-delete`} className="product-details" role="region" aria-label={`Delete ${name}`}>
              <p>Remove <strong>{name}</strong> from this category?</p><div className="repeater-add"><button type="button" className="secondary" onClick={() => setActive(null)}>Cancel</button><button type="button" className="primary" onClick={() => { onChange(rows.filter((_, i) => i !== index)); setActive(null); }}>Delete product</button></div>
            </div>
          </td></tr>
        </Fragment>;
      })}
    </tbody></table></div>
    <button type="button" className="secondary" onClick={() => { onChange([...rows, { name: '', image: '' }]); setActive({ index: rows.length, mode: 'edit' }); }}><Plus size={16} />Add product</button>
  </div>;
}
function Repeater({ value, onChange, kind, onBusy }: { value: Value | undefined; onChange: (value: Value) => void; kind: 'products' | 'sections' | 'gallery' | 'items' | 'steps' | 'strings' | 'pairs' | 'handledProducts'; onBusy: (busy: boolean) => void }) {
  const rows = (Array.isArray(value) ? value : []).map(entry => kind === 'handledProducts' && typeof entry === 'string' ? { name: entry, image: '' } : entry) as Value[];
  const [layout, setLayout] = useState('scope');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  async function galleryUpload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true); onBusy(true); setUploadError('');
    const added: string[] = [];
    try { for (const file of Array.from(files)) added.push(await uploadFile(file)); }
    catch (error) { setUploadError((error as Error).message); }
    finally { if (added.length) onChange([...rows, ...added]); setUploading(false); onBusy(false); }
  }
  const update = (index: number, entry: Value) => onChange(rows.map((row, i) => i === index ? entry : row));
  const move = (index: number, delta: number) => { const next = [...rows]; [next[index], next[index + delta]] = [next[index + delta], next[index]]; onChange(next); };
  return <div className="repeater">{rows.map((entry, index) => {
    const row = (typeof entry === 'object' && entry && !Array.isArray(entry) ? entry : {}) as Row;
    const set = (key: string, value: Value) => update(index, { ...row, [key]: value });
    const type = String(row.type);
    return <section className="repeat-card" key={index}><div className="repeat-heading"><strong>{kind === 'strings' || kind === 'handledProducts' ? `Item ${index + 1}` : kind === 'pairs' ? `Detail ${index + 1}` : kind === 'sections' ? sectionLayouts[type] : `${kind === 'products' ? 'Product' : kind === 'steps' ? 'Step' : kind === 'items' ? 'Scope item' : 'Image'} ${index + 1}`}</strong><div><button type="button" aria-label="Move up" disabled={!index} onClick={() => move(index, -1)}><ArrowUp size={15} /></button><button type="button" aria-label="Move down" disabled={index === rows.length - 1} onClick={() => move(index, 1)}><ArrowDown size={15} /></button><button type="button" aria-label="Remove item" onClick={() => onChange(rows.filter((_, i) => i !== index))}><Trash2 size={15} /></button></div></div>
      {kind === 'handledProducts' ? <><label>Item text<input value={String(row.name || '')} required onChange={event => set('name', event.target.value)} /></label><UploadField value={String(row.image || '')} onChange={value => set('image', value)} onBusy={onBusy} /></> : kind === 'strings' ? <label>Item text<input value={String(entry || '')} onChange={event => update(index, event.target.value)} /></label> : kind === 'pairs' ? <><label>Label<input value={String(row.label || '')} onChange={event => set('label', event.target.value)} /></label><label>Value<input value={String(row.value || '')} onChange={event => set('value', event.target.value)} /></label></> : kind === 'gallery' ? <UploadField value={String(entry || '')} onChange={value => update(index, value)} onBusy={onBusy} /> : kind === 'products' ? <><label>Product name<input value={String(row.name || '')} required onChange={event => set('name', event.target.value)} /></label><UploadField value={String(row.image || '')} onChange={value => set('image', value)} onBusy={onBusy} /></> : kind === 'items' || kind === 'steps' ? <><label>{kind === 'items' ? 'Title' : 'Name'}<input required value={String(row[kind === 'items' ? 'title' : 'name'] || '')} onChange={event => set(kind === 'items' ? 'title' : 'name', event.target.value)} /></label><label>Icon<select value={String(row.icon || 'Check')} onChange={event => set('icon', event.target.value)}>{['Check', 'Layers', 'Settings', 'Factory', 'Package', 'Search', 'Lightbulb', 'Truck', 'Wrench'].map(icon => <option key={icon}>{icon}</option>)}</select></label>{kind === 'items' && <label>Description<textarea value={String(row.description || '')} onChange={event => set('description', event.target.value)} /></label>}</> : <>
        <label className="check-label"><input type="checkbox" checked={Boolean(row.hidden)} onChange={event => set('hidden', event.target.checked)} />Hide this section</label>
        <label>Heading<input required value={String(row.heading || '')} onChange={event => set('heading', event.target.value)} /></label>
        {['scope', 'approach', 'cta'].includes(type) && <label>Description<RichEditor value={String(row.description || '')} onChange={value => set('description', value)} /></label>}
        {['scope', 'approach', 'cta'].includes(type) && <UploadField value={String(row[type === 'scope' ? 'image' : 'backgroundImage'] || '')} onChange={value => set(type === 'scope' ? 'image' : 'backgroundImage', value)} onBusy={onBusy} />}
        {type === 'scope' && <><label>Scope heading<input value={String(row.scopeHeading || '')} onChange={event => set('scopeHeading', event.target.value)} /></label><Repeater kind="items" value={row.items} onChange={value => set('items', value)} onBusy={onBusy} /></>}
        {type === 'journey' && <Repeater kind="steps" value={row.steps} onChange={value => set('steps', value)} onBusy={onBusy} />}
        {type === 'supporting' && <Reference field={{ key: 'relatedServices', label: 'Related services', type: 'multiReference', resource: 'services' }} value={row.relatedServices} onChange={value => set('relatedServices', value)} />}
        {type === 'cta' && <label>Button text<input value={String(row.buttonText || '')} onChange={event => set('buttonText', event.target.value)} /></label>}
      </>}
    </section>;
  })}{uploadError && <p className="form-error" role="alert">{uploadError}</p>}<div className="repeater-add">{kind === 'gallery' && <label className="upload-button"><Upload size={16} />{uploading ? 'Uploading...' : 'Upload gallery images'}<input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={event => { galleryUpload(event.target.files); event.target.value = ''; }} /></label>}{kind === 'sections' && <select aria-label="Section layout" value={layout} onChange={event => setLayout(event.target.value)}>{Object.entries(sectionLayouts).map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select>}<button className="secondary" type="button" onClick={() => onChange([...rows, kind === 'gallery' || kind === 'strings' ? '' : kind === 'pairs' ? { label: '', value: '' } : kind === 'sections' ? { type: layout, heading: sectionLayouts[layout], hidden: false, items: [], steps: [], relatedServices: [] } : kind === 'products' || kind === 'handledProducts' ? { name: '', image: '' } : kind === 'steps' ? { name: '', icon: 'Check' } : { title: '', description: '', icon: 'Check' }])}><Plus size={16} />Add {kind === 'sections' ? 'section' : kind === 'products' ? 'product' : kind === 'gallery' ? 'image' : kind === 'pairs' ? 'detail' : 'item'}</button></div></div>;
}
export default function RecordEditor({ resource, record, readOnly, close, saved }: { resource: string; record?: Row; readOnly?: boolean; close: () => void; saved: (record?: Row) => void }) {
  const formId = useId();
  const definition = definitions[resource];
  const publishing = resource === 'projects' || resource === 'productCategories';
  const [data, setData] = useState<Row>(() => Object.fromEntries(definition.fields.filter(field => !(record && field.type === 'resume')).map(field => [field.key, record?.[field.key] ?? (field.options ? field.options[0] : field.type === 'number' ? 0 : field.type === 'boolean' ? field.key === 'isVisible' : ['list', 'products', 'gallery', 'sections', 'multiReference', 'strings', 'pairs', 'handledProducts'].includes(field.type || '') ? [] : field.type === 'reference' ? null : field.type === 'date' ? new Date().toISOString().slice(0, 10) : '')])));
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [uploads, setUploads] = useState(0);
  const onBusy = (busy: boolean) => setUploads(value => Math.max(0, value + (busy ? 1 : -1)));
  const slugEdited = useRef(Boolean(record?.slug));
  const set = (key: string, value: Value) => {
    if (key === 'slug') slugEdited.current = true;
    setData(data => ({ ...data, [key]: value,
      ...(resource === 'services' && key === 'serviceName' && !slugEdited.current ? { slug: String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') } : {}),
      ...(key === 'enquiryType' ? { referenceId: null } : {}) }));
  };
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (readOnly) return; setBusy(true); setError('');
    try { if (resource === 'services' && !data.bannerImage) throw new Error('A banner image is required.'); const result = await api(`admin/${resource}${record ? `/${record._id}` : ''}`, { method: record ? 'PATCH' : 'POST', body: JSON.stringify({ ...data, ...(publishing ? { isPublished: (event.nativeEvent as SubmitEvent).submitter?.getAttribute('data-publish') === 'true' } : {}) }) }); toast.success(publishing ? result.data.isPublished ? 'Published successfully.' : 'Draft saved.' : 'Changes saved.'); saved(result.data); } catch (error) { setError((error as Error).message); } finally { setBusy(false); }
  }
  const Container = PageForm;
  const title = `${readOnly ? 'View' : record ? 'Edit' : 'Add'} ${definition.singular}`;
  return <Container title={title} close={close}><form aria-label={title} onSubmit={submit}><div className="modal-body"><fieldset disabled={readOnly || busy || uploads > 0}><div className="form-grid">{definition.fields.map((field, index) => {
    const value = data[field.key];
    if (field.key === 'referenceId') { const resource = ({ Service: 'services', Project: 'projects', 'Product Portfolio': 'productCategories' } as Record<string, string>)[String(data.enquiryType)]; if (!resource) return null; field = { ...field, resource }; }
    if (field.type === 'resume' && record) return <div className="field" key={field.key}><span>Resume</span><a target="_blank" rel="noreferrer" className="secondary" href={`/api/backend/admin/jobApplications/${record._id}/resume`}>Download private resume</a>{!readOnly && <UploadField value={String(value || '')} onChange={value => set(field.key, value)} resume onBusy={onBusy} />}</div>;
    return <Fragment key={field.key}>{field.group && field.group !== definition.fields[index - 1]?.group && <h2 className="form-section-heading">{field.group}</h2>}<div data-field={field.key} className={`field ${['rich', 'textarea', 'sections', 'products', 'gallery', 'multiReference', 'strings', 'pairs', 'handledProducts'].includes(field.type || '') ? 'full' : ''}`}><label htmlFor={`${formId}-${field.key}`}>{field.label}{field.required ? ' *' : ''}</label>{field.options ? <select id={`${formId}-${field.key}`} value={String(value || '')} onChange={event => set(field.key, event.target.value)}>{field.options.map(option => <option key={option}>{option}</option>)}</select>
      : field.type === 'boolean' ? <label className="check-label"><input id={`${formId}-${field.key}`} type="checkbox" checked={Boolean(value)} onChange={event => set(field.key, event.target.checked)} />Enabled</label>
      : field.type === 'reference' || field.type === 'multiReference' ? <Reference id={`${formId}-${field.key}`} field={field} value={value} onChange={value => set(field.key, value)} />
      : field.type === 'rich' ? <RichEditor value={String(value || '')} onChange={value => set(field.key, value)} />
      : field.type === 'image' || field.type === 'resume' || field.type === 'pdf' ? <UploadField value={String(value || '')} onChange={value => set(field.key, value)} resume={field.type === 'resume'} brochure={field.type === 'pdf'} onBusy={onBusy} />
      : field.type === 'products' ? <ProductTable value={value} onChange={value => set(field.key, value)} onBusy={onBusy} readOnly={readOnly} />
      : field.type === 'sections' && resource === 'services' ? <ServiceSectionBuilder value={value} onChange={value => set(field.key, value)} onBusy={onBusy} currentId={record?._id ? String(record._id) : undefined} ImageField={UploadField} RichField={RichEditor} />
      : field.type === 'sections' || field.type === 'gallery' || field.type === 'strings' || field.type === 'pairs' || field.type === 'handledProducts' ? <Repeater kind={field.type} value={value} onChange={value => set(field.key, value)} onBusy={onBusy} />
      : field.type === 'textarea' ? <textarea id={`${formId}-${field.key}`} value={String(value || '')} required={field.required} onChange={event => set(field.key, event.target.value)} />
      : <input id={`${formId}-${field.key}`} type={field.type === 'list' ? 'text' : field.type || 'text'} min={field.type === 'number' ? 0 : undefined} required={field.required} placeholder={field.type === 'list' ? field.key === 'secondaryKeywords' ? 'Separate keywords with commas' : 'Separate cities with commas' : ''} value={field.type === 'list' ? (Array.isArray(value) ? value.join(', ') : '') : field.type === 'date' ? String(value || '').slice(0, 10) : String(value ?? '')} onChange={event => set(field.key, field.type === 'list' ? event.target.value.split(',').map(str => str.trimStart()) : field.type === 'number' ? Number(event.target.value) : event.target.value)} />}</div></Fragment>;
  })}</div></fieldset>{error && <p className="form-error" role="alert">{error}</p>}</div><footer><button type="button" className="secondary" onClick={close}>{readOnly ? 'Close' : 'Cancel'}</button>{publishing && !readOnly && <span className="publishing-hint">{record?.isPublished ? 'Published' : 'Draft'} - Thumbnail required to publish{resource === 'projects' ? ', along with categories and project scope.' : '.'}</span>}{!readOnly && (publishing ? <><button type="submit" className="secondary" data-publish="false" disabled={busy || uploads > 0}>Save Draft</button><button type="submit" className="primary" data-publish="true" disabled={busy || uploads > 0}>{busy ? 'Saving...' : uploads ? 'Uploading...' : 'Publish'}</button></> : <button className="primary" disabled={busy || uploads > 0}>{busy ? 'Saving...' : uploads ? 'Uploading...' : 'Save changes'}</button>)}</footer></form></Container>;
}
