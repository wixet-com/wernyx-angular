// @vitest-environment jsdom
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { I18n, provideI18n } from './i18n';
import { WX_EN as EN } from './messages/ui.en';
import { WX_ES as ES } from './messages/ui.es';
import { LOCALE_STORAGE_KEY, detectLocale } from './locales';
import { translate } from './translate';

function leaves(node: unknown, prefix = ''): Record<string, string> {
  if (typeof node === 'string') return { [prefix]: node };
  return Object.entries(node as object).reduce(
    (all, [key, value]) => ({ ...all, ...leaves(value, prefix ? `${prefix}.${key}` : key) }),
    {} as Record<string, string>,
  );
}

describe('i18n', () => {
  afterEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('detects the language: stored preference → browser → English', () => {
    expect(detectLocale('es', ['en-US'])).toBe('es');
    expect(detectLocale(null, ['fr-FR', 'es-MX'])).toBe('es');
    expect(detectLocale('xx', ['de-DE'])).toBe('en');
  });

  it('the library languages have the same keys and no empty text', () => {
    const en = leaves(EN);
    const es = leaves(ES);
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
    for (const [key, text] of Object.entries({ ...en, ...es }))
      expect(text.trim(), key).not.toBe('');
  });

  it('interpolates parameters and keeps missing ones visible', () => {
    expect(translate(EN, 'ui.progressOf', { name: 'photo.jpg' })).toBe('Progress of photo.jpg');
    expect(translate(EN, 'ui.progressOf')).toBe('Progress of {name}');
  });

  it('ICU plurals: exact number, language categories and formatted #', () => {
    const results = '{count, plural, =0 {No rows} one {# row of {name}} other {# rows of {name}}}';
    const messages = { ...EN, ui: { ...EN.ui, table: { ...EN.ui.table, results } } };
    const t = (count: number, locale = 'en-GB') =>
      translate(messages, 'ui.table.results', { count, name: 'Ana' }, locale);
    expect(t(0)).toBe('No rows');
    expect(t(1)).toBe('1 row of Ana');
    expect(t(1234)).toBe('1,234 rows of Ana');
    expect(t(1234, 'es-ES')).toBe('1234 rows of Ana');
  });

  it('switches language at runtime, remembers it and updates <html lang>', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    const i18n = TestBed.inject(I18n);
    expect(i18n.t('ui.close')).toBe('Close');

    i18n.setLocale('es');
    TestBed.tick();
    expect(i18n.t('ui.close')).toBe('Cerrar');
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('es');
    expect(document.documentElement.lang).toBe('es');
  });

  it('formats dates and numbers by language', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'es');
    const i18n = TestBed.inject(I18n);
    expect(i18n.formatNumber(1234.5)).toBe('1234,5');
    expect(i18n.formatDate('2026-10-03T12:00:00Z', 'date')).toMatch(/oct/i);
    expect(i18n.formatDate(undefined)).toBe('');
  });

  it('uses the app dictionaries when given with provideI18n', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'es');
    const close = { ...ES.ui, close: 'Salir' };
    TestBed.configureTestingModule({
      providers: [provideI18n({ en: EN, es: { ...ES, ui: close } })],
    });
    expect(TestBed.inject(I18n).t('ui.close')).toBe('Salir');
  });
});
