'use client';

import { useEffect } from 'react';
import session from '../../../shared/admin-session.json';

export default function SessionKeeper() {
  useEffect(() => {
    const interval = session.refreshIntervalSeconds * 1000;
    const controller = new AbortController();
    let lastActivity = Date.now();
    let lastRenewed = 0;
    let lastAttempt = 0;
    let pending = false;
    async function renew() {
      const now = Date.now();
      if (controller.signal.aborted || pending || document.visibilityState !== 'visible' || now - lastAttempt < 60000 || now - lastRenewed < interval || lastActivity <= lastRenewed || now - lastActivity > interval) return;
      lastAttempt = now;
      pending = true;
      try {
        const response = await fetch('/api/auth/refresh', { method: 'POST', cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) });
        if (controller.signal.aborted) return;
        if (response.status === 401) window.location.assign(new URL('/login', window.location.origin).href);
        if (response.ok) lastRenewed = now;
      } catch { /* Temporary network failures are retried without discarding the session. */ }
      finally { pending = false; }
    }
    const activity = () => { lastActivity = Date.now(); void renew(); };
    const visible = () => { if (document.visibilityState === 'visible') activity(); };
    const events = ['pointerdown', 'pointermove', 'keydown', 'scroll'] as const;
    for (const event of events) window.addEventListener(event, activity, { passive: true });
    document.addEventListener('visibilitychange', visible);
    const timer = window.setInterval(renew, 60000);
    void renew();
    return () => {
      controller.abort();
      window.clearInterval(timer);
      for (const event of events) window.removeEventListener(event, activity);
      document.removeEventListener('visibilitychange', visible);
    };
  }, []);
  return null;
}
