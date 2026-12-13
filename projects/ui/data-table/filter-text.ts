import type { I18n } from '@wernyx/ui';
import { formatDateRange } from '@wernyx/ui';
import type { WxDateRange } from '@wernyx/ui';
import type { WxFilterOption, WxFilterType, WxNumberRange } from './data-table-filters';
import type { WxDataTableState, WxColumn } from './data-table-state';
import type { RowData } from '@tanstack/angular-table';

/** The value of a filter in a few words, for its chip ("Ready, Error", "≥ 10"…). */
export function describeFilter(
  i18n: I18n,
  type: WxFilterType,
  value: unknown,
  options: readonly WxFilterOption[],
): string {
  const labelOf = (key: string) => options.find((option) => option.value === key)?.label ?? key;
  switch (type) {
    case 'text':
      return `“${String(value)}”`;
    case 'select':
      return labelOf(String(value));
    case 'multiSelect': {
      const labels = (value as readonly string[]).map(labelOf);
      return labels.length > 2
        ? i18n.t('ui.table.andMore', { first: labels[0], count: labels.length - 1 })
        : labels.join(', ');
    }
    case 'number': {
      const [min, max] = value as WxNumberRange;
      const format = (n: number) => i18n.formatNumber(n);
      if (min !== null && max !== null) return `${format(min)} – ${format(max)}`;
      return min !== null
        ? i18n.t('ui.table.atLeast', { min: format(min) })
        : i18n.t('ui.table.atMost', { max: format(max!) });
    }
    case 'date':
      return formatDateRange(i18n, value as WxDateRange);
    case 'boolean':
      return i18n.t(value ? 'ui.table.yes' : 'ui.table.no');
  }
}

/**
 * Options of a select/multiSelect filter: those of the column or, in local mode, the
 * distinct values in the data (applying the other filters).
 */
export function filterOptions<T extends RowData>(
  state: WxDataTableState<T>,
  column: WxColumn<T>,
): readonly WxFilterOption[] {
  const declared = column.columnDef.meta?.filter?.options;
  if (declared) return declared;
  if (state.mode === 'server') return [];
  return [...column.getFacetedUniqueValues().keys()]
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter((value) => value !== null && value !== undefined && value !== '')
    .map(String)
    .filter((value, index, all) => all.indexOf(value) === index)
    .sort((a, b) => a.localeCompare(b))
    .map((value) => ({ value, label: value }));
}
