import { content, type Content } from './content';

/** Keep the public API's publication rules and display order across every page. */
export async function publishedServices(): Promise<{ data: Content[]; error?: string }> {
  const first = await content('services');
  if (first.error) return { data: [], error: first.error };
  const data = [...first.data];
  for (let page = 2; page <= (first.pagination?.pages ?? 1); page++) {
    const next = await content('services', `page=${page}`);
    if (next.error) return { data: [], error: next.error };
    data.push(...next.data);
  }
  return { data };
}
