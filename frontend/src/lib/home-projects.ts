import { content, type Content } from './content';

export async function homepageProjects(): Promise<{ data: Content[]; error?: string }> {
  const first = await content('projects');
  if (first.error) return { data: [], error: first.error };
  const data = [...first.data];
  for (let page = 2; page <= (first.pagination?.pages ?? 1); page++) {
    const next = await content('projects', `page=${page}`);
    if (next.error) return { data: [], error: next.error };
    data.push(...next.data);
  }
  return { data: [...new Map(data.map(project => [String(project._id), project])).values()] };
}
