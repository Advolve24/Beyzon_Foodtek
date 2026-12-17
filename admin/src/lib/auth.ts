import 'server-only';
import { cookies } from 'next/headers';
export const SESSION_COOKIE = 'beyzon_admin_session';
export const SESSION_SECONDS = 60 * 60 * 8;
export const API_URL = process.env.API_URL || 'http://127.0.0.1:5000';
export async function isAuthenticated() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  try { return (await fetch(`${API_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(5000) })).ok; } catch { return false; }
}
