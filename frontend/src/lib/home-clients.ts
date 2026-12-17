import { content, type Content } from './content';

/** The public endpoint applies Clientele's isVisible publication setting. */
export async function homepageClients(): Promise<{ data: Content[]; error?: string }> {
  const first = await content('clients');
  if (first.error) return { data: [], error: first.error };
  const data = [...first.data];
  for (let page = 2; page <= (first.pagination?.pages ?? 1); page++) {
    const next = await content('clients', `page=${page}`);
    if (next.error) return { data: [], error: next.error };
    data.push(...next.data);
  }
  return { data: [...new Map(data.map(client => [String(client._id), client])).values()] };
}
