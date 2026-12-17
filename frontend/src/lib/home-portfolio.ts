import { content, type Content } from './content';

/** The API caps each response at 100, so collect every published page. */
export async function homepagePortfolio(): Promise<{ data: Content[]; error?: string }> {
  const first = await content('productCategories');
  if (first.error) return { data: [], error: first.error };
  const data = [...first.data];
  for (let page = 2; page <= (first.pagination?.pages ?? 1); page++) {
    const next = await content('productCategories', `page=${page}`);
    // Avoid presenting a partially loaded portfolio as the complete selection.
    if (next.error) return { data: [], error: next.error };
    data.push(...next.data);
  }
  return { data: [...new Map(data.map(item => [String(item._id), item])).values()] };
}
