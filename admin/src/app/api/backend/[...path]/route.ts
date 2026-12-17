import { cookies } from 'next/headers';
import { API_URL, SESSION_COOKIE } from '@/lib/auth';
import { requestBody } from '@/lib/request-body';
async function proxy(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const parts = (await context.params).path;
  if (!['admin', 'auth'].includes(parts[0]) || parts.some(part => !/^[a-zA-Z0-9_-]+$/.test(part))) return Response.json({ error: 'Not found.' }, { status: 404 });
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return Response.json({ error: 'Please sign in.' }, { status: 401 });
  if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'Invalid request origin.' }, { status: 403 });
  const headers = new Headers({ Authorization: `Bearer ${token}` });
  if (request.headers.has('content-type')) headers.set('Content-Type', request.headers.get('content-type')!);
  if (Number(request.headers.get('content-length')) > 11 * 1024 * 1024) return Response.json({ error: 'Upload too large.' }, { status: 413 });
  try {
    const upstream = await fetch(`${API_URL}/api/${parts.join('/')}${new URL(request.url).search}`, { method: request.method, headers, body: ['GET', 'HEAD'].includes(request.method) ? undefined : await requestBody(request), cache: 'no-store', signal: AbortSignal.timeout(30000) });
    const out = new Headers({ 'Cache-Control': 'no-store' });
    for (const key of ['content-type', 'content-disposition', 'x-content-type-options', 'content-security-policy']) if (upstream.headers.has(key)) out.set(key, upstream.headers.get(key)!);
    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch (error) { return Response.json({ error: error instanceof RangeError ? 'Upload too large.' : 'The API is unavailable. Please try again.' }, { status: error instanceof RangeError ? 413 : 503 }); }
}
export { proxy as GET, proxy as POST, proxy as PATCH, proxy as DELETE };
