import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';

const THEME_STORAGE_KEY = 'carexpense_theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly isDark = signal(this.getInitialTheme());

  constructor() {
    effect(() => {
      const isDark = this.isDark();
      const root = this.document.documentElement;

      root.classList.toggle('dark', isDark);
      root.style.colorScheme = isDark ? 'dark' : 'light';
      this.document.defaultView?.localStorage.setItem(
        THEME_STORAGE_KEY,
        isDark ? 'dark' : 'light'
      );
    });
  }

  toggleTheme(): void {
    this.isDark.update((isDark) => !isDark);
  }

  private getInitialTheme(): boolean {
    const savedTheme = this.document.defaultView?.localStorage.getItem(THEME_STORAGE_KEY);

    if (savedTheme === 'dark') {
      return true;
    }
    if (savedTheme === 'light') {
      return false;
    }

    return (
      this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
    );
  }
}
