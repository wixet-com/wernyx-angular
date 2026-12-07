import type { I18n } from '../i18n/i18n';
import { parseIsoDate, type WxDateRange, type WxIsoDate } from './date-utils';

/** 'Oct 5, 2026' in the active language. */
export function formatIsoDate(i18n: I18n, iso: WxIsoDate | null | undefined): string {
  const date = parseIsoDate(iso);
  return date ? new Intl.DateTimeFormat(i18n.intl(), { dateStyle: 'medium' }).format(date) : '';
}

/** 'Oct 1 – 5, 2026', 'From Oct 1, 2026', 'Until Oct 5, 2026' or ''. */
export function formatDateRange(i18n: I18n, range: WxDateRange | null | undefined): string {
  const format = new Intl.DateTimeFormat(i18n.intl(), { dateStyle: 'medium' });
  const from = parseIsoDate(range?.from);
  const to = parseIsoDate(range?.to);
  if (from && to)
    return range!.from === range!.to ? format.format(from) : format.formatRange(from, to);
  if (from) return i18n.t('ui.date.since', { date: format.format(from) });
  if (to) return i18n.t('ui.date.until', { date: format.format(to) });
  return '';
}
