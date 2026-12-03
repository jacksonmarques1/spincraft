'use client';
import { useSyncExternalStore } from 'react';

const themeKey = 'spincraft-theme';
const currentTheme = () => document.documentElement.dataset.theme === 'dark';
const initialTheme = () => false;

function subscribe(update: () => void) {
  function sync(event: StorageEvent) {
    if (event.key !== themeKey && event.key !== null) return;
    document.documentElement.dataset.theme = event.newValue === 'dark' ? 'dark' : 'light';
    update();
  }
  window.addEventListener('spincraft-theme', update);
  window.addEventListener('storage', sync);
  return () => {
    window.removeEventListener('spincraft-theme', update);
    window.removeEventListener('storage', sync);
  };
}

function changeTheme(button: HTMLButtonElement) {
  const root = document.documentElement;
  if (root.dataset.themeWave) return;
  const next = currentTheme() ? 'light' : 'dark';
  function apply() {
    root.dataset.theme = next;
    try { localStorage.setItem(themeKey, next); } catch {}
    window.dispatchEvent(new Event('spincraft-theme'));
  }
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply();
    return;
  }
  const box = button.getBoundingClientRect();
  root.style.setProperty('--theme-x', (box.left + box.width / 2) + 'px');
  root.style.setProperty('--theme-y', (box.top + box.height / 2) + 'px');
  root.dataset.themeWave = next;
  const transition = document.startViewTransition(apply);
  void transition.finished.finally(() => { delete root.dataset.themeWave; });
}

export function ThemeSwitch() {
  const dark = useSyncExternalStore(subscribe, currentTheme, initialTheme);
  return <button type="button" className="theme-switch" role="switch" aria-label="Modo escuro" aria-checked={dark}
    title={dark ? 'Ativar modo claro' : 'Ativar modo escuro'} onClick={event => changeTheme(event.currentTarget)}>
    <span className="theme-track" aria-hidden="true"><span className="theme-thumb">
      <svg className="theme-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></svg>
      <svg className="theme-moon" viewBox="0 0 24 24"><path d="M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10Z"/></svg>
    </span></span>
  </button>;
}
