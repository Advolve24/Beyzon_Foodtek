import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_URL, SESSION_COOKIE, SESSION_SECONDS } from '@/lib/auth';

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  try {
    const upstream = await fetch(`${API_URL}/api/auth/refresh`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(10000) });
    const data = await upstream.json();
    if (!upstream.ok) return NextResponse.json(data, { status: upstream.status });
    if (typeof data.token !== 'string' || !data.token) throw new Error('Missing session token.');
    const response = NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
    response.cookies.set(SESSION_COOKIE, data.token, { httpOnly: true, secure: new URL(request.url).protocol === 'https:', sameSite: 'strict', maxAge: SESSION_SECONDS, path: '/' });
    return response;
  } catch {
    return NextResponse.json({ error: 'Cannot renew the session right now. Please try again.' }, { status: 503 });
  }
}
