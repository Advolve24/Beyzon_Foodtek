import 'server-only';
import { cookies } from 'next/headers';
import session from '../../../shared/admin-session.json';
export const SESSION_COOKIE = 'beyzon_admin_session';
export const SESSION_SECONDS = session.lifetimeSeconds;
export const API_URL = process.env.API_URL || 'http://127.0.0.1:5000';
export async function isAuthenticated() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const response = await fetch(`${API_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (response.status === 401 || response.status === 403) return false;
  if (!response.ok) throw new Error('The API is temporarily unavailable. Your session has not been cleared.');
  return true;
}
