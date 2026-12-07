import { describe, expect, it } from 'vitest';
import {
  addMonths,
  firstDayOfWeek,
  isoDateOf,
  monthGrid,
  normalizeRange,
  parseIsoDate,
  presetRange,
} from './date-utils';

describe('date-utils', () => {
  it('validates real ISO days', () => {
    expect(parseIsoDate('2026-02-29')).toBeNull();
    expect(parseIsoDate('2028-02-29')?.getDate()).toBe(29);
    expect(parseIsoDate('2026-1-5')).toBeNull();
  });

  it('adds months without jumping to the next month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-03-15', -3)).toBe('2025-12-15');
  });

  it('the month grid starts on the first day of the week of the language', () => {
    // Oct 1, 2026 is a Thursday
    const monday = monthGrid('2026-10-05', 1);
    expect(monday).toHaveLength(6);
    expect(monday[0][0]).toBe('2026-09-28');
    expect(monthGrid('2026-10-05', 0)[0][0]).toBe('2026-09-27');
    expect(firstDayOfWeek('es-ES')).toBe(1);
    expect(firstDayOfWeek('en-US')).toBe(0);
  });

  it('normalizes ranges: sorts endpoints and ignores invalid dates', () => {
    expect(normalizeRange({ from: '2026-10-09', to: '2026-10-01' })).toEqual({
      from: '2026-10-01',
      to: '2026-10-09',
    });
    expect(normalizeRange({ from: 'yesterday', to: null })).toBeNull();
    expect(normalizeRange({ to: '2026-10-01' })).toEqual({ from: null, to: '2026-10-01' });
  });

  it('the local day of an API value', () => {
    expect(isoDateOf('2026-10-05')).toBe('2026-10-05');
    expect(isoDateOf(new Date(2026, 9, 5, 23, 59))).toBe('2026-10-05');
    expect(isoDateOf('not-a-date')).toBeNull();
    expect(isoDateOf(null)).toBeNull();
  });

  it('range shortcuts counted from today', () => {
    expect(presetRange('last7Days', '2026-10-05')).toEqual({
      from: '2026-09-29',
      to: '2026-10-05',
    });
    expect(presetRange('lastMonth', '2026-03-31')).toEqual({
      from: '2026-02-01',
      to: '2026-02-28',
    });
  });
});
