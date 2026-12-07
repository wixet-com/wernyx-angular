import { DOCUMENT, Service, effect, inject, signal } from '@angular/core';

export type WxColorScheme = 'light' | 'dark';

const STORAGE_KEY = 'wx-theme';

/**
 * Stores the active theme and applies it as an attribute on <html>:
 *   <html data-theme="dark">
 * The CSS (styles/themes.css) reacts to that attribute; components know
 * nothing about the theme.
 *
 * `@Service()` = a single instance for the whole app.
 */
@Service()
export class WxTheme {
  // inject(DOCUMENT) instead of the global `document`: it also works in SSR and tests.
  private readonly document = inject(DOCUMENT);

  // Start with what the index.html script already set, so as not to override it.
  readonly theme = signal<WxColorScheme>(
    this.document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light',
  );

  constructor() {
    // effect() runs again every time theme() changes: it keeps
    // the DOM and localStorage in sync without having to remember it by hand.
    effect(() => {
      const theme = this.theme();
      this.document.documentElement.dataset['theme'] = theme;
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // Private mode or blocked storage: the theme still works, it is just not remembered.
      }
    });
  }

  toggle(): void {
    this.theme.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
  }
}
