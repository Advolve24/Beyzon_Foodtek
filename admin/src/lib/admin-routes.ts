export const moduleResources: Record<string, string> = {
  enquiries: 'enquiries', projects: 'projects', services: 'services',
  'product-portfolio': 'productCategories', clientele: 'clients', 'our-team': 'teamMembers',
  career: 'jobs', blog: 'blogs',
};
export function resourceForSection(section: string, tab = '') {
  if (section === 'career' && tab === 'applications') return 'jobApplications';
  if (section === 'blog' && tab === 'categories') return 'blogCategories';
  if (tab) return undefined;
  return moduleResources[section];
}
function locationFor(resource: string) {
  if (resource === 'jobApplications') return { section: 'career', tab: 'applications' };
  if (resource === 'blogCategories') return { section: 'blog', tab: 'categories' };
  const section = Object.keys(moduleResources).find(key => moduleResources[key] === resource);
  if (!section) throw new Error('Unknown admin module.');
  return { section, tab: '' };
}
export function listHref(resource: string, saved = false) {
  const { section, tab } = locationFor(resource);
  const query = new URLSearchParams();
  if (tab) query.set('tab', tab);
  if (saved) query.set('saved', String(Date.now()));
  return `/${section}${query.size ? `?${query}` : ''}`;
}
export function editorHref(resource: string, recordId?: string) {
  const { section, tab } = locationFor(resource);
  return `/${section}/${recordId ? `${encodeURIComponent(recordId)}/edit` : 'new'}${tab ? `?tab=${tab}` : ''}`;
}
export function viewHref(resource: string, recordId: string) {
  const { section, tab } = locationFor(resource);
  return `/${section}/${encodeURIComponent(recordId)}/view${tab ? `?tab=${tab}` : ''}`;
}
