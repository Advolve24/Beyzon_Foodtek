export type Content = { [key: string]: string | number | boolean | null | Content | Content[] | string[] };
export const API_URL = process.env.API_URL || 'http://127.0.0.1:5000';
// Adapt the new portfolio API to the existing website components without redesigning them.
function websiteContent(resource: string, row: Content): Content {
  if (resource === 'productCategories') return { ...row, categoryName: row.name, categoryImage: row.thumbnailImage, entryCount: (row.products as Content[] || []).length, productsHandled: (row.products as Content[] || []).map(product => ({ ...product, productName: product.name, productImage: product.image })) };
  if (resource === 'projects') {
    const escape = (value: unknown) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
    return { ...row, processingArea: row.title, projectImage: row.thumbnailImage, client: { clientName: row.clientName }, gallery: row.galleryImages, productCategories: row.categoryDetails, productsHandled: ((row.productsHandled || []) as (string | Content)[]).map(item => typeof item === 'string' ? { productName: item } : { ...item, productName: item.name, productImage: item.image }), description: (row.projectScope as string[] || []).map(item => `<p>${escape(item)}</p>`).join('') };
  }
  return row;
}
export type Pagination = { page: number; limit: number; total: number; pages: number };
export async function content(resource: string, query = '', limit = 100): Promise<{ data: Content[]; error?: string; pagination?: Pagination }> {
  try {
    const response = await fetch(`${API_URL}/api/public/${resource}?limit=${limit}${query ? `&${query}` : ''}`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error('Unable to load content.');
    const result = await response.json();
    return { ...result, data: result.data.map((row: Content) => websiteContent(resource, row)) };
  } catch { return { data: [], error: 'Content is temporarily unavailable. Please try again shortly.' }; }
}
export async function detail(resource: string, slug: string): Promise<{ data?: Content; error?: string; missing?: boolean }> {
  try { const response = await fetch(`${API_URL}/api/public/${resource}/${encodeURIComponent(slug)}`, { cache: 'no-store', signal: AbortSignal.timeout(5000) }); if (response.status === 404) return { missing: true }; if (!response.ok) throw new Error(); const result = await response.json(); return { ...result, data: websiteContent(resource, result.data) }; } catch { return { error: 'Content is temporarily unavailable. Please try again shortly.' }; }
}
export const titleOf = (row: Content) => String(row.serviceName || row.name || row.title || row.categoryName || row.processingArea || row.jobTitle || row.clientName || row.fullName || '');
export function serviceKeywords(row: Content): string[] {
  const primary = typeof row.primarySeoKeyword === 'string' ? row.primarySeoKeyword : '';
  const secondary = Array.isArray(row.secondaryKeywords) ? row.secondaryKeywords : [];
  return [...new Set([primary, ...secondary].filter((value): value is string => typeof value === 'string').map(value => value.trim()).filter(Boolean))];
}
export const asset = (value: unknown) => {
  const path = typeof value === 'string' ? value.trim() : '';
  if (!path) return '';
  if (/^(https?:\/\/|\/\/|data:|blob:)/i.test(path) || /^\/(images|videos|brand)\//.test(path)) return path;
  return `${(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
};
export const routes: Record<string, { resource: string; title: string; description: string }> = {
  services: { resource: 'services', title: 'Our Services', description: 'Expertise across the food processing journey.' },
  projects: { resource: 'projects', title: 'Our Projects', description: 'Food processing facilities, brought to life.' },
  'product-portfolio': { resource: 'productCategories', title: 'Product Portfolio', description: 'Explore the products we help you process.' },
  clientele: { resource: 'clients', title: 'Our Clientele', description: 'The businesses we work alongside.' },
  'our-team': { resource: 'teamMembers', title: 'Our Team', description: 'Meet the people behind Beyzon Foodtek.' },
  career: { resource: 'jobs', title: 'Build your career with us', description: 'Explore opportunities at Beyzon Foodtek.' },
  blog: { resource: 'blogs', title: 'Insights & Articles', description: 'Ideas and insights from the food processing industry.' },
};
