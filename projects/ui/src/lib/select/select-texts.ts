import { InjectionToken, Provider, inject } from '@angular/core';
import { I18n } from '../i18n/i18n';

/** Texts that wx-select and wx-combobox show and announce (screen reader). */
export interface WxSelectTexts {
  placeholder: string;
  noResults: string;
  loading: string;
  error: string;
  clear: string;
  /** Receives the minimum number of characters. */
  minLength: (min: number) => string;
  /** Screen reader announcement when the list changes. */
  results: (count: number) => string;
}

/**
 * Texts of the active language. They are getters: each read queries the language
 * signal, so the templates re-render when it changes.
 */
function i18nTexts(i18n: I18n): WxSelectTexts {
  return {
    get placeholder() {
      return i18n.t('ui.select.placeholder');
    },
    get noResults() {
      return i18n.t('ui.select.noResults');
    },
    get loading() {
      return i18n.t('ui.select.loading');
    },
    get error() {
      return i18n.t('ui.select.error');
    },
    get clear() {
      return i18n.t('ui.select.clear');
    },
    minLength: (min) => i18n.t('ui.select.minLength', { min }),
    results: (count) => i18n.t('ui.select.results', { count }),
  };
}

/**
 * Injection token with the texts. Defaults to those of the active language
 * (i18n, ui.select.* keys). To change one in a specific place:
 *
 *   providers: [provideWxSelectTexts({ noResults: 'No users' })]
 */
export const WX_SELECT_TEXTS = new InjectionToken<WxSelectTexts>('WX_SELECT_TEXTS', {
  factory: () => i18nTexts(inject(I18n)),
});

export function provideWxSelectTexts(texts: Partial<WxSelectTexts>): Provider {
  return {
    provide: WX_SELECT_TEXTS,
    // defineProperties and not Object.assign: getters do not accept assignment.
    useFactory: () =>
      Object.defineProperties(i18nTexts(inject(I18n)), Object.getOwnPropertyDescriptors(texts)),
  };
}
