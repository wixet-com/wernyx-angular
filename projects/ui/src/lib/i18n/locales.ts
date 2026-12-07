/** Available languages. To add one: its code here, its dictionary in messages/ and in MESSAGES. */
export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** Name of each language in that language (recognizable even if you do not understand the current one). */
export const LOCALE_NAMES: Record<Locale, string> = { es: 'Español', en: 'English' };

/** BCP 47 tag for Intl (dates and numbers). */
export const INTL_LOCALE: Record<Locale, string> = { es: 'es-ES', en: 'en-GB' };

export const LOCALE_STORAGE_KEY = 'wx-locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Stored preference → browser language → English. */
export function detectLocale(stored: string | null, languages: readonly string[]): Locale {
  if (isLocale(stored)) return stored;
  for (const language of languages) {
    const base = language.toLowerCase().split('-')[0];
    if (isLocale(base)) return base;
  }
  return 'en';
}
