import {
  DOCUMENT,
  InjectionToken,
  Service,
  computed,
  effect,
  inject,
  signal,
  type Provider,
} from '@angular/core';
import { INTL_LOCALE, LOCALE_STORAGE_KEY, detectLocale, type Locale } from './locales';
import { WX_EN } from './messages/ui.en';
import { WX_ES } from './messages/ui.es';
import {
  translate,
  type MessageKey,
  type MessageParams,
  type Messages,
  type Translation,
} from './translate';

/**
 * Dictionaries per language. By default, only the library texts. The type is the minimum that is
 * always present (the library's): the app keys are guaranteed by `provideI18n`, which requires the
 * full registered dictionary. This way it compiles the same from the sources as from the package.
 */
export const WX_MESSAGES = new InjectionToken<Readonly<Record<Locale, Translation<typeof WX_EN>>>>(
  'WX_MESSAGES',
  {
    factory: () => ({ en: WX_EN, es: WX_ES }),
  },
);

/**
 * App dictionaries. Each one includes the library's, so if any is missing
 * it does not compile:
 *
 *   export const APP_EN = { ...WX_EN, nav: NAV_EN, … } as const;
 *   export const APP_ES: Translation<typeof APP_EN> = { ...WX_ES, nav: NAV_ES, … };
 *
 *   providers: [provideI18n({ en: APP_EN, es: APP_ES })]
 */
export function provideI18n(
  messages: Readonly<Record<Locale, Messages & Translation<typeof WX_EN>>>,
): Provider {
  return { provide: WX_MESSAGES, useValue: messages };
}

export type DateStyle = 'date' | 'datetime' | 'time';

const DATE_FORMATS: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  date: { dateStyle: 'medium' },
  datetime: { dateStyle: 'medium', timeStyle: 'short' },
  time: { timeStyle: 'medium' },
};

/**
 * Interface language, switchable at runtime.
 *
 *   {{ 'ui.dialogs.confirm' | t }}                   ← in templates (TranslatePipe)
 *   {{ 'ui.progressOf' | t: { name: file.name } }}
 *   this.i18n.t('ui.dialogs.error')                  ← in TS
 *
 * `locale` is a signal: everything that translates reads it, so changing the language
 * repaints the app without reloading. It is stored in localStorage (local preference, the
 * API does not store the language) and reflected in <html lang> for screen readers.
 */
@Service()
export class I18n {
  private readonly document = inject(DOCUMENT);
  private readonly dictionaries = inject(WX_MESSAGES);
  private readonly localeSignal = signal<Locale>(this.initialLocale());

  readonly locale = this.localeSignal.asReadonly();
  /** Intl tag of the current language, for APIs that need it (e.g. formatFileSize). */
  readonly intl = computed(() => INTL_LOCALE[this.localeSignal()]);
  private readonly messages = computed(() => this.dictionaries[this.localeSignal()]);

  constructor() {
    effect(() => {
      const locale = this.localeSignal();
      this.document.documentElement.lang = locale;
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, locale);
      } catch {
        // Storage blocked: the language still works, it is just not remembered.
      }
    });
  }

  setLocale(locale: Locale): void {
    this.localeSignal.set(locale);
  }

  t(key: MessageKey, params?: MessageParams): string {
    return translate(this.messages(), key, params, this.intl());
  }

  formatDate(
    value: string | number | Date | null | undefined,
    style: DateStyle = 'datetime',
  ): string {
    if (value === null || value === undefined || value === '') return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(this.intl(), DATE_FORMATS[style]).format(date);
  }

  formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(this.intl(), options).format(value);
  }

  private initialLocale(): Locale {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    } catch {
      // ignored: without storage the browser language is used
    }
    const languages = this.document.defaultView?.navigator.languages ?? [];
    return detectLocale(stored, languages);
  }
}
