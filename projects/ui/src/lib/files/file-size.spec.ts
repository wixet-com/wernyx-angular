import { describe, expect, it } from 'vitest';
import { formatFileSize } from './file-size';

describe('formatFileSize', () => {
  it('uses the largest unit that keeps the value above 1', () => {
    expect(formatFileSize(0, 'en')).toBe('0 B');
    expect(formatFileSize(1000, 'en')).toBe('1,000 B');
    expect(formatFileSize(1536, 'en')).toBe('1.5 KB');
    expect(formatFileSize(5 * 1024 ** 3, 'en')).toBe('5 GB');
  });

  it('shows no decimals from 100 up', () => {
    expect(formatFileSize(150.4 * 1024 ** 2, 'en')).toBe('150 MB');
  });

  it('respects the decimal separator of the locale', () => {
    expect(formatFileSize(1536, 'es-ES')).toBe('1,5 KB');
  });

  it('returns an empty string for invalid values', () => {
    expect(formatFileSize(-1)).toBe('');
    expect(formatFileSize(Number.NaN)).toBe('');
  });
});
