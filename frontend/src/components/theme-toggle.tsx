'use client';

import { useRef, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';

function subscribe(notify: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === 'beyzon-theme' || event.key === null) {
      document.documentElement.dataset.theme = event.newValue === 'dark' ? 'dark' : 'light';
      notify();
    }
  }
  window.addEventListener('beyzon-theme-change', notify);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('beyzon-theme-change', notify);
    window.removeEventListener('storage', onStorage);
  };
}

export default function ThemeToggle() {
  const button = useRef<HTMLButtonElement>(null);
  const transitioning = useRef(false);
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === 'dark', () => false);
  async function toggle() {
    if (transitioning.current) return;
    const root = document.documentElement;
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let applied = false;
    const applyTheme = () => {
      if (applied) return;
      applied = true;
      flushSync(() => {
        root.dataset.theme = theme;
        try { localStorage.setItem('beyzon-theme', theme); } catch { /* Keep the toggle usable when storage is unavailable. */ }
        window.dispatchEvent(new Event('beyzon-theme-change'));
      });
    };
    if (preference.matches || typeof document.startViewTransition !== 'function' || typeof root.animate !== 'function' || !button.current) {
      applyTheme();
      return;
    }

    const bounds = button.current.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 1;
    let transition: ViewTransition | undefined;
    let animation: Animation | undefined;
    const onPreferenceChange = () => {
      if (preference.matches) {
        transition?.skipTransition();
        animation?.cancel();
      }
    };

    transitioning.current = true;
    root.setAttribute('data-theme-reveal', '');
    preference.addEventListener('change', onPreferenceChange);
    try {
      transition = document.startViewTransition(applyTheme);
      await transition.ready;
      if (!preference.matches) {
        animation = root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, {
          duration: 600,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)',
          fill: 'both',
        });
        await animation.finished;
      }
      await transition.finished;
    } catch {
      // A skipped/failed snapshot must still apply the selected theme exactly once.
      transition?.skipTransition();
      applyTheme();
    } finally {
      animation?.cancel();
      preference.removeEventListener('change', onPreferenceChange);
      root.removeAttribute('data-theme-reveal');
      transitioning.current = false;
    }
  }
  return <button ref={button} type="button" className="beyzon-theme-toggle" onClick={toggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} aria-pressed={dark} title={dark ? 'Light theme' : 'Dark theme'}>{dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}</button>;
}
