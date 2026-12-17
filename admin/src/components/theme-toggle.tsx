'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';

const storageKey = 'beyzon-admin-theme';
const changeEvent = 'admin-theme-change';

function subscribe(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key !== storageKey && event.key !== null) return;
    document.documentElement.dataset.theme = event.newValue === 'light' ? 'light' : 'dark';
    onChange();
  }
  window.addEventListener(changeEvent, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

export default function ThemeToggle() {
  const light = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === 'light', () => false);
  const label = `Switch to ${light ? 'dark' : 'light'} theme`;

  function toggle() {
    const theme = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(storageKey, theme); } catch { /* Keep the toggle usable when storage is unavailable. */ }
    window.dispatchEvent(new Event(changeEvent));
  }

  return <button type="button" className="theme-toggle icon-button" role="switch" aria-checked={light} aria-label={label} title={label} onClick={toggle}>{light ? <Moon size={21} /> : <Sun size={21} />}</button>;
}
