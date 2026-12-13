import {
  constructFilterFn,
  filterFn_inNumberRange,
  filterFn_includesString,
} from '@tanstack/angular-table';
import { normalize } from '@wernyx/ui';
import { inRange, isoDateOf, normalizeRange, type WxDateRange } from '@wernyx/ui';

/*
 * FILTER TYPES of a column. Each type defines:
 *  - which control is rendered (see column-filter.ts);
 *  - the shape of its value (what reaches `request().filters` in server mode);
 *  - how it filters in memory (local mode), with the functions below.
 *
 *   type         | control                          | value
 *   text         | "Contains…" input                | string
 *   number       | minimum and maximum              | [min | null, max | null]
 *   select       | one option (radios)              | string
 *   multiSelect  | several options (checkboxes)     | string[]
 *   date         | shortcuts + range calendar       | { from, to } as ISO days
 *   boolean      | Any / Yes / No                   | boolean
 */
export type WxFilterType = 'text' | 'number' | 'select' | 'multiSelect' | 'date' | 'boolean';

export interface WxFilterOption {
  /** Compared with String(cell value); it is what goes to the URL and to the API. */
  readonly value: string;
  readonly label: string;
}

export interface WxColumnFilter {
  readonly type: WxFilterType;
  /**
   * Options for select/multiSelect. In local mode, if missing, they come from the values
   * in the data. In server mode they are required (there is only one page).
   */
  readonly options?: readonly WxFilterOption[];
  /**
   * 'text': fewest and most characters of the term, after trimming (an API may reject a
   * shorter search). The editor does not apply a term outside these bounds. In server mode
   * the list contract fills them from the API schema.
   */
  readonly minLength?: number;
  readonly maxLength?: number;
}

/** Bounds of a text term; empty is always allowed because it removes the filter. */
export interface WxTextLength {
  readonly minLength?: number;
  readonly maxLength?: number;
}

/** Does the text term fit its bounds? Counts characters (code points) after trimming, like the API. */
export function textFitsLength(text: string, { minLength, maxLength }: WxTextLength): boolean {
  const length = [...text.trim()].length;
  if (length === 0) return true;
  return length >= (minLength ?? 1) && length <= (maxLength ?? Number.POSITIVE_INFINITY);
}

export type WxNumberRange = readonly [number | null, number | null];
export type WxFilterValue = string | WxNumberRange | readonly string[] | WxDateRange | boolean;

/** Does the value filter nothing? (Then the filter is removed instead of storing an empty one.) */
export function isEmptyFilterValue(type: WxFilterType, value: unknown): boolean {
  switch (type) {
    case 'text':
    case 'select':
      return typeof value !== 'string' || value.trim() === '';
    case 'number':
      return !Array.isArray(value) || (value[0] == null && value[1] == null);
    case 'multiSelect':
      return !Array.isArray(value) || value.length === 0;
    case 'date':
      return normalizeRange(value as WxDateRange | null) === null;
    case 'boolean':
      return typeof value !== 'boolean';
  }
}

const textFilter = constructFilterFn({
  ...filterFn_includesString,
  // "jose" finds "José"
  resolveFilterValue: (value: unknown) => normalize(String(value ?? '').trim()),
  resolveDataValue: (value: unknown) => normalize(String(value ?? '')),
});

const equalsFilter = constructFilterFn({
  filter: (dataValue: unknown, filterValue: string | boolean) =>
    typeof filterValue === 'boolean'
      ? Boolean(dataValue) === filterValue
      : String(dataValue) === filterValue,
  autoRemove: (value: unknown) => value === undefined || value === null || value === '',
});

const inValuesFilter = constructFilterFn({
  filter: (dataValue: unknown, filterValue: readonly string[]) =>
    Array.isArray(dataValue)
      ? dataValue.some((item) => filterValue.includes(String(item)))
      : filterValue.includes(String(dataValue)),
  autoRemove: (value: unknown) => !Array.isArray(value) || value.length === 0,
});

/** By local days: "until the 5th" includes all of the 5th, whatever the time zone. */
const dateRangeFilter = constructFilterFn({
  filter: (dataValue: unknown, filterValue: WxDateRange) => {
    const day = isoDateOf(dataValue);
    return day !== null && inRange(day, filterValue);
  },
  resolveFilterValue: (value: WxDateRange) => normalizeRange(value),
  autoRemove: (value: unknown) => normalizeRange(value as WxDateRange | null) === null,
});

/** Function registry (`filterFns` slot of the features). */
export const WX_FILTER_FNS = {
  wxText: textFilter,
  wxNumberRange: filterFn_inNumberRange,
  wxEquals: equalsFilter,
  wxIn: inValuesFilter,
  wxDateRange: dateRangeFilter,
};

export const FILTER_FN_BY_TYPE: Record<WxFilterType, keyof typeof WX_FILTER_FNS> = {
  text: 'wxText',
  number: 'wxNumberRange',
  select: 'wxEquals',
  multiSelect: 'wxIn',
  date: 'wxDateRange',
  boolean: 'wxEquals',
};
