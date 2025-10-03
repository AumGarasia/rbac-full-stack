import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'secure-tasks.theme'; // 'dark' | 'light' | 'system'

type ThemePref = 'dark' | 'light' | 'system';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private pref = signal<ThemePref>('system');
  isDark = signal<boolean>(false);

  constructor() {
    // read stored preference (fallback to system)
    const saved = (localStorage.getItem(STORAGE_KEY) as ThemePref) || 'system';
    this.setPreference(saved, false);

    // react to system changes when on 'system'
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (mq?.addEventListener) {
      mq.addEventListener('change', (e) => {
        if (this.pref() === 'system') this.apply(e.matches);
      });
    }
  }

  toggle(): void {
    // simple toggle between light and dark (don’t use system here)
    const next = this.isDark() ? 'light' : 'dark';
    this.setPreference(next);
  }

  setPreference(next: ThemePref, persist = true): void {
    this.pref.set(next);
    const dark =
      next === 'dark' ||
      (next === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    this.apply(dark);
    if (persist) localStorage.setItem(STORAGE_KEY, next);
  }

  private apply(dark: boolean): void {
    this.isDark.set(dark);
    const root = document.documentElement; // <html>
    root.classList.toggle('dark', dark);
  }
}
