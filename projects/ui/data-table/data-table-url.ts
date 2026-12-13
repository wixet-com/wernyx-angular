import type { ColumnFiltersState, SortingState } from '@tanstack/angular-table';
import { normalizeRange, type WxDateRange } from '@wernyx/ui';
import { isEmptyFilterValue, type WxFilterType, type WxNumberRange } from './data-table-filters';

/*
 * Table state ⇄ URL parameters, so a link to a filtered view can be shared and
 * kept when reloading or going back.
 *
 *   ?sort=name,-createdAt     sort (- = descending; several = multi-sort)
 *   &page=2&size=50           page (from 1) and rows per page
 *   &f.name=demo              text / select
 *   &f.size=10..200           number (optional bounds: "10..", "..200")
 *   &f.status=ready&f.status=failed   multiSelect (repeated parameter)
 *   &f.created=2026-10-01..2026-10-05 dates
 *   &f.archived=true          yes/no
 *
 * With `prefix` ("videos.") several tables can live on the same page.
 */

export interface WxUrlState {
  readonly sorting: SortingState;
  readonly filters: ColumnFiltersState;
  /** From 0. */
  readonly pageIndex: number;
  readonly pageSize: number;
}

export type WxQueryParams = Record<string, string | string[] | null>;

export function stateToParams(
  state: WxUrlState,
  types: ReadonlyMap<string, WxFilterType>,
  prefix: string,
  defaultPageSize: number,
): WxQueryParams {
  const params: WxQueryParams = {
    [`${prefix}sort`]: state.sorting.length
      ? state.sorting.map((s) => (s.desc ? `-${s.id}` : s.id)).join(',')
      : null,
    [`${prefix}page`]: state.pageIndex > 0 ? String(state.pageIndex + 1) : null,
    [`${prefix}size`]: state.pageSize !== defaultPageSize ? String(state.pageSize) : null,
  };
  for (const [id, type] of types) {
    const value = state.filters.find((filter) => filter.id === id)?.value;
    params[`${prefix}f.${id}`] =
      value === undefined || isEmptyFilterValue(type, value) ? null : encodeFilter(type, value);
  }
  return params;
}

export function paramsToState(
  params: Readonly<Record<string, string | readonly string[] | undefined>>,
  types: ReadonlyMap<string, WxFilterType>,
  prefix: string,
  defaultPageSize: number,
): WxUrlState {
  const one = (key: string) => {
    const value = params[`${prefix}${key}`];
    return Array.isArray(value) ? value[0] : (value as string | undefined);
  };
  const sorting: SortingState = (one('sort') ?? '')
    .split(',')
    .filter(Boolean)
    .map((part: string) => ({ id: part.replace(/^-/, ''), desc: part.startsWith('-') }))
    .filter((sort: { id: string }) => sort.id);
  const page = Number(one('page'));
  const size = Number(one('size'));

  const filters: ColumnFiltersState = [];
  for (const [id, type] of types) {
    const raw = params[`${prefix}f.${id}`];
    if (raw === undefined) continue;
    const value = decodeFilter(type, raw);
    if (value !== undefined && !isEmptyFilterValue(type, value)) filters.push({ id, value });
  }

  return {
    sorting,
    filters,
    pageIndex: Number.isInteger(page) && page > 1 ? page - 1 : 0,
    pageSize: Number.isInteger(size) && size > 0 && size <= 500 ? size : defaultPageSize,
  };
}

function encodeFilter(type: WxFilterType, value: unknown): string | string[] {
  switch (type) {
    case 'number': {
      const [min, max] = value as WxNumberRange;
      return `${min ?? ''}..${max ?? ''}`;
    }
    case 'date': {
      const range = normalizeRange(value as WxDateRange)!;
      return `${range.from ?? ''}..${range.to ?? ''}`;
    }
    case 'multiSelect':
      return [...(value as readonly string[])];
    case 'boolean':
      return String(value);
    default:
      return String(value);
  }
}

function decodeFilter(type: WxFilterType, raw: string | readonly string[]): unknown {
  const text = Array.isArray(raw) ? raw[0] : (raw as string);
  switch (type) {
    case 'number': {
      const [min, max] = text.split('..');
      const toNumber = (part: string | undefined) =>
        part === undefined || part === '' || Number.isNaN(Number(part)) ? null : Number(part);
      return [toNumber(min), toNumber(max)];
    }
    case 'date': {
      const [from, to] = text.split('..');
      return normalizeRange({ from: from || null, to: to || null });
    }
    case 'multiSelect':
      return Array.isArray(raw) ? [...raw] : [raw];
    case 'boolean':
      return text === 'true' ? true : text === 'false' ? false : undefined;
    default:
      return text;
  }
}
