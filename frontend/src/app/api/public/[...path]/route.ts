import { API_URL } from '@/lib/content';
import { requestBody } from '@/lib/request-body';
export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'Invalid origin.' }, { status: 403 });
  const parts = (await context.params).path.join('/');
  if (!['enquiries', 'applications', 'uploads/resume'].includes(parts)) return Response.json({ error: 'Not found.' }, { status: 404 });
  if (Number(request.headers.get('content-length')) > 11 * 1024 * 1024) return Response.json({ error: 'File too large.' }, { status: 413 });
  try {
    const response = await fetch(`${API_URL}/api/public/${parts}`, { method: 'POST', headers: { 'Content-Type': request.headers.get('content-type') || 'application/json' }, body: await requestBody(request), signal: AbortSignal.timeout(30000) });
    return new Response(response.body, { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch (error) { return Response.json({ error: error instanceof RangeError ? 'File too large.' : 'The service is temporarily unavailable. Please try again.' }, { status: error instanceof RangeError ? 413 : 503 }); }
}
