import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_URL, SESSION_COOKIE, SESSION_SECONDS } from '@/lib/auth';
export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  try {
    const result = await fetch(`${API_URL}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(await request.json()), signal: AbortSignal.timeout(10000) });
    const data = await result.json();
    if (!result.ok) return NextResponse.json(data, { status: result.status });
    const response = NextResponse.json({ admin: data.admin });
    response.cookies.set(SESSION_COOKIE, data.token, { httpOnly: true, secure: new URL(request.url).protocol === 'https:', sameSite: 'strict', maxAge: SESSION_SECONDS, path: '/' });
    return response;
  } catch { return NextResponse.json({ error: 'Cannot reach the API. Check the backend configuration.' }, { status: 503 }); }
}
export async function DELETE(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) { try { await fetch(`${API_URL}/api/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(5000) }); } catch { /* Always clear the local session. */ } }
  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'strict', maxAge: 0, path: '/' });
  return response;
}
