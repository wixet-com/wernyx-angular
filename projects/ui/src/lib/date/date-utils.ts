/*
 * Calendar dates as ISO text ('2026-10-05'), without time or time zone.
 * A filter "from October 1 to 5" must not shift by a day depending on the browser's
 * time zone, and the text is compared directly ('2026-10-01' < '2026-10-05'),
 * stored in the URL and sent to an API as is.
 */

/** A calendar day: 'YYYY-MM-DD'. */
export type WxIsoDate = string;

/** Range of days, both inclusive. An endpoint set to null = open. */
export interface WxDateRange {
  readonly from: WxIsoDate | null;
  readonly to: WxIsoDate | null;
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The day (in local time) of a Date. */
export function toIsoDate(date: Date): WxIsoDate {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local midnight of an ISO day, or null if it is not a valid date. */
export function parseIsoDate(iso: string | null | undefined): Date | null {
  const match = iso ? ISO.exec(iso) : null;
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
    ? date
    : null;
}

export function isIsoDate(value: unknown): value is WxIsoDate {
  return typeof value === 'string' && parseIsoDate(value) !== null;
}

/**
 * The local day of any date value (Date, timestamp, '2026-10-05T10:00:00Z'…).
 * To compare API data with a filter by days.
 */
export function isoDateOf(value: unknown): WxIsoDate | null {
  if (typeof value === 'string' && ISO.test(value)) return isIsoDate(value) ? value : null;
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value as string | number);
  return Number.isNaN(date.getTime()) ? null : toIsoDate(date);
}

export function todayIso(): WxIsoDate {
  return toIsoDate(new Date());
}

export function addDays(iso: WxIsoDate, days: number): WxIsoDate {
  const date = parseIsoDate(iso)!;
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** Adds months keeping the day if it exists (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(iso: WxIsoDate, months: number): WxIsoDate {
  const date = parseIsoDate(iso)!;
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return toIsoDate(date);
}

export function startOfMonth(iso: WxIsoDate): WxIsoDate {
  return `${iso.slice(0, 7)}-01`;
}

export function endOfMonth(iso: WxIsoDate): WxIsoDate {
  return addDays(addMonths(startOfMonth(iso), 1), -1);
}

/** Day of the week: 0 = Sunday … 6 = Saturday. */
export function weekdayOf(iso: WxIsoDate): number {
  return parseIsoDate(iso)!.getDay();
}

/** First day of the week for the language (0 = Sunday, 1 = Monday). */
export function firstDayOfWeek(intlLocale: string): number {
  try {
    const locale = new Intl.Locale(intlLocale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const info = locale.getWeekInfo?.() ?? locale.weekInfo;
    if (info) return info.firstDay % 7;
  } catch {
    // invalid locale: fall through to the code below
  }
  return /^en-(US|CA)|^ja|^pt-BR/.test(intlLocale) ? 0 : 1;
}

/** The 6 weeks shown in the month of `iso` (always 42 days: the grid does not jump). */
export function monthGrid(iso: WxIsoDate, firstDay: number): WxIsoDate[][] {
  const first = startOfMonth(iso);
  let day = addDays(first, -((weekdayOf(first) - firstDay + 7) % 7));
  const weeks: WxIsoDate[][] = [];
  for (let w = 0; w < 6; w++) {
    const week: WxIsoDate[] = [];
    for (let d = 0; d < 7; d++) {
      week.push(day);
      day = addDays(day, 1);
    }
    weeks.push(week);
  }
  return weeks;
}

/** Sorts the endpoints and sets the empty ones to null. null if the range ends up empty. */
export function normalizeRange(range: Partial<WxDateRange> | null | undefined): WxDateRange | null {
  const from = isIsoDate(range?.from) ? range.from : null;
  const to = isIsoDate(range?.to) ? range.to : null;
  if (!from && !to) return null;
  return from && to && to < from ? { from: to, to: from } : { from, to };
}

/** Is `iso` inside the range (endpoints included, open if null)? */
export function inRange(iso: WxIsoDate, range: WxDateRange): boolean {
  return (!range.from || iso >= range.from) && (!range.to || iso <= range.to);
}

export type WxDatePreset = 'today' | 'last7Days' | 'last30Days' | 'thisMonth' | 'lastMonth';

export const WX_DATE_PRESETS: readonly WxDatePreset[] = [
  'today',
  'last7Days',
  'last30Days',
  'thisMonth',
  'lastMonth',
];

/** The range of a shortcut, counted from `today`. */
export function presetRange(preset: WxDatePreset, today: WxIsoDate = todayIso()): WxDateRange {
  switch (preset) {
    case 'today':
      return { from: today, to: today };
    case 'last7Days':
      return { from: addDays(today, -6), to: today };
    case 'last30Days':
      return { from: addDays(today, -29), to: today };
    case 'thisMonth':
      return { from: startOfMonth(today), to: endOfMonth(today) };
    case 'lastMonth': {
      const previous = addMonths(startOfMonth(today), -1);
      return { from: previous, to: endOfMonth(previous) };
    }
  }
}
