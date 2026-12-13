import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  Directive,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  output,
} from '@angular/core';
import { FlexRender, type Cell, type RowData } from '@tanstack/angular-table';
import { I18n } from '@wernyx/ui';
import { TranslatePipe } from '@wernyx/ui';
import { WxButton } from '@wernyx/ui';
import { parseIsoDate } from '@wernyx/ui';
import { WxEmptyState } from '@wernyx/ui';
import { WxNativeSelect } from '@wernyx/ui';
import { WX_MOBILE_QUERY, injectMediaQuery } from '@wernyx/ui';
import { WxNotification } from '@wernyx/ui';
import { WxPopovers } from '@wernyx/ui';
import { WxSkeleton } from '@wernyx/ui';
import { WxTable, WxTableContainer } from '@wernyx/ui';
import {
  columnLabel,
  type WxColumn,
  type WxDataTableState,
  type WxTableFeatures,
} from './data-table-state';
import {
  WxColumnsPanel,
  WxFilterPopover,
  WxFiltersPanel,
  type WxFilterField,
} from './filter-panels';
import { describeFilter, filterOptions } from './filter-text';
import {
  ArrowDown as LucideArrowDown,
  ArrowUp as LucideArrowUp,
  ChevronLeft as LucideChevronLeft,
  ChevronRight as LucideChevronRight,
  ChevronsLeft as LucideChevronsLeft,
  ChevronsRight as LucideChevronsRight,
  ChevronsUpDown as LucideChevronsUpDown,
  Columns3 as LucideColumns3,
  Funnel as LucideFunnel,
  FunnelX as LucideFunnelX,
  Inbox as LucideInbox,
  SearchX as LucideSearchX,
  SlidersHorizontal as LucideSlidersHorizontal,
} from 'lucide';
import { WxIcon } from '@wernyx/ui';

/**
 * Custom template for the cells of a column (by its id):
 *
 *   <wx-data-table [table]="videos" …>
 *     <ng-template wxCell="status" let-video>
 *       <wx-status [status]="…">{{ … }}</wx-status>
 *     </ng-template>
 *   </wx-data-table>
 *
 * Context: $implicit = the row (original object), value = cell value.
 */
@Directive({ selector: 'ng-template[wxCell]' })
export class WxCellTemplate {
  readonly column = input.required<string>({ alias: 'wxCell' });
  readonly template = inject(TemplateRef);
}

/**
 * Bulk actions: shown in the selection bar when rows are selected.
 *   <div wxTableActions><button wxButton …>Delete</button></div>
 */
@Directive({ selector: '[wxTableActions]', host: { class: 'flex flex-wrap gap-2' } })
export class WxTableActions {}

const SKELETON_ROWS = [0, 1, 2, 3, 4];

/** When a filter opens, focus goes to its first control (or to the calendar's active day). */
const EDITOR_FOCUS = 'wx-filter-editor input, wx-filter-editor [data-date][tabindex="0"]';

/**
 * Complete data table: sorting and filtering from the headers, active filter
 * chips, selection with bulk actions, visible columns, pagination and loading,
 * error and empty states. On a phone, each row is a card.
 *
 *   protected readonly people = injectDataTable({ columns, data: () => … });
 *
 *   <wx-data-table [table]="people" [label]="'people.title' | t" [loading]="…" />
 *
 * How everything is defined (columns, filters, server mode, URL): data-table-state.ts and
 * docs/ui-components.md.
 */
@Component({
  selector: 'wx-data-table',
  imports: [
    WxIcon,
    NgTemplateOutlet,
    FlexRender,
    WxButton,
    WxEmptyState,
    WxNativeSelect,
    WxNotification,
    WxSkeleton,
    WxTable,
    WxTableContainer,
    TranslatePipe,
  ],
  host: { class: 'block' },
  templateUrl: './data-table.html',
})
export class WxDataTable<T extends RowData> {
  private readonly i18n = inject(I18n);
  private readonly popovers = inject(WxPopovers);

  readonly table = input.required<WxDataTableState<T>>();
  /** Accessible name of the table. */
  readonly label = input.required<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly error = input(false, { transform: booleanAttribute });
  readonly emptyHeading = input<string>();
  readonly emptyDescription = input<string>();
  /** paging 'none' with an API that loads "more": there are more rows to request. */
  readonly hasMore = input(false, { transform: booleanAttribute });
  readonly loadingMore = input(false, { transform: booleanAttribute });
  readonly retry = output<void>();
  readonly loadMore = output<void>();

  protected readonly cellTemplates = contentChildren(WxCellTemplate);
  protected readonly mobile = injectMediaQuery(WX_MOBILE_QUERY);

  protected readonly icons = {
    sortNone: LucideChevronsUpDown,
    sortAsc: LucideArrowUp,
    sortDesc: LucideArrowDown,
    filter: LucideFunnel,
    filterActive: LucideFunnelX,
    filters: LucideSlidersHorizontal,
    columns: LucideColumns3,
    first: LucideChevronsLeft,
    previous: LucideChevronLeft,
    next: LucideChevronRight,
    last: LucideChevronsRight,
    empty: LucideInbox,
    noResults: LucideSearchX,
  };
  protected readonly skeletonRows = SKELETON_ROWS;

  protected readonly tt = computed(() => this.table().table);
  protected readonly headers = computed(() => this.tt().getHeaderGroups()[0]?.headers ?? []);
  protected readonly rows = computed(() => this.tt().getRowModel().rows);
  private readonly leafColumns = computed(() => this.tt().getAllLeafColumns() as WxColumn<T>[]);

  protected readonly filterableColumns = computed(() =>
    this.leafColumns().filter((column) => column.columnDef.meta?.filter && column.getCanFilter()),
  );
  protected readonly activeFilterCount = computed(() => this.table().filters().length);
  protected readonly chips = computed(() => {
    const columns = this.leafColumns();
    return this.table()
      .filters()
      .flatMap((filter) => {
        const column = columns.find((candidate) => candidate.id === filter.id);
        const type = column?.columnDef.meta?.filter?.type;
        if (!column || !type) return [];
        const label = columnLabel(column);
        const text = describeFilter(
          this.i18n,
          type,
          filter.value,
          filterOptions(this.table(), column),
        );
        return [{ id: filter.id, column, label, text, full: `${label}: ${text}` }];
      });
  });

  protected readonly sortOptions = computed(() =>
    this.leafColumns()
      .filter((column) => column.getCanSort())
      .flatMap((column) => {
        const label = columnLabel(column);
        return [
          { value: `${column.id}:asc`, label: `${label} ↑ ${this.i18n.t('ui.table.ascending')}` },
          { value: `${column.id}:desc`, label: `${label} ↓ ${this.i18n.t('ui.table.descending')}` },
        ];
      }),
  );
  protected readonly sortKey = computed(() => {
    const first = this.table().sorting()[0];
    return first ? `${first.id}:${first.desc ? 'desc' : 'asc'}` : '';
  });
  protected readonly hideableColumns = computed(() =>
    this.leafColumns().filter((column) => column.getCanHide()),
  );

  // ---------- Selection ----------
  protected readonly selectedCount = computed(() => this.table().selectedIds().length);
  protected readonly allPageSelected = computed(() => {
    this.table().selectedIds();
    return this.rows().length > 0 && this.tt().getIsAllPageRowsSelected();
  });
  protected readonly somePageSelected = computed(() => {
    this.table().selectedIds();
    return this.tt().getIsSomePageRowsSelected();
  });

  // ---------- Pagination ----------
  protected readonly pageCount = computed(() => {
    this.table().pagination();
    return this.tt().getPageCount();
  });
  protected readonly showPager = computed(() => {
    const state = this.table();
    if (state.paging === 'cursor') return state.canPreviousPage() || state.canNextPage();
    if (state.paging === 'none') return false;
    return (state.resultCount() ?? 0) > Math.min(...state.pageSizes);
  });
  protected readonly rangeText = computed(() => {
    const state = this.table();
    const total = state.resultCount();
    if (state.paging !== 'pages' || total === null || total === 0) return '';
    const { pageIndex, pageSize } = state.pagination();
    const from = pageIndex * pageSize + 1;
    return this.i18n.t('ui.table.range', {
      from: this.i18n.formatNumber(from),
      to: this.i18n.formatNumber(Math.min(from + this.rows().length - 1, total)),
      total: this.i18n.formatNumber(total),
    });
  });
  protected readonly pageText = computed(() => {
    const page = this.table().pagination().pageIndex + 1;
    const pages = this.pageCount();
    return this.table().paging === 'pages' && pages > 0
      ? this.i18n.t('ui.table.page', { page, pages })
      : this.i18n.t('ui.table.pageUnknown', { page });
  });

  /** Screen reader announcement when a filter changes the number of results. */
  protected readonly resultsText = computed(() => {
    const count = this.table().resultCount();
    return this.table().hasFilters() && !this.loading() && count !== null
      ? this.i18n.t('ui.table.results', { count })
      : '';
  });

  // ---------- Template helpers ----------
  protected labelOf(column: WxColumn<T>): string {
    return columnLabel(column);
  }

  protected isEnd(column: WxColumn<T>): boolean {
    return column.columnDef.meta?.align === 'end';
  }

  protected hasFilter(column: WxColumn<T>): boolean {
    return !!column.columnDef.meta?.filter && column.getCanFilter();
  }

  protected ariaSort(column: WxColumn<T>): 'ascending' | 'descending' | 'none' | null {
    if (!column.getCanSort()) return null;
    const sorted = column.getIsSorted();
    return sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none';
  }

  protected sortIcon(column: WxColumn<T>) {
    const sorted = column.getIsSorted();
    return sorted === 'asc'
      ? this.icons.sortAsc
      : sorted === 'desc'
        ? this.icons.sortDesc
        : this.icons.sortNone;
  }

  /** Position in a multi-sort (1, 2…); null when sorting by a single column. */
  protected sortPosition(column: WxColumn<T>): number | null {
    const sorting = this.table().sorting();
    const index = sorting.findIndex((sort) => sort.id === column.id);
    return sorting.length > 1 && index >= 0 ? index + 1 : null;
  }

  protected templateFor(columnId: string): TemplateRef<unknown> | null {
    return this.cellTemplates().find((cell) => cell.column() === columnId)?.template ?? null;
  }

  protected formatted(cell: Cell<WxTableFeatures, T, unknown>): string {
    const value = cell.getValue();
    if (value === null || value === undefined || value === '') return '';
    switch (cell.column.columnDef.meta?.format) {
      case 'number':
        return typeof value === 'number' ? this.i18n.formatNumber(value) : String(value);
      case 'date':
      case 'datetime': {
        const style = cell.column.columnDef.meta!.format as 'date' | 'datetime';
        const day = typeof value === 'string' ? parseIsoDate(value) : null;
        return this.i18n.formatDate(day ?? (value as string | number | Date), style);
      }
      default:
        return String(value);
    }
  }

  /** Card cells (phone): the title one separately and without the hidden ones. */
  protected titleCell(cells: Cell<WxTableFeatures, T, unknown>[]) {
    return cells.find((cell) => cell.column.columnDef.meta?.mobile === 'title') ?? null;
  }

  protected cardCells(cells: Cell<WxTableFeatures, T, unknown>[]) {
    return cells.filter((cell) => !cell.column.columnDef.meta?.mobile);
  }

  /** For "Select …": the text of the title column, or the row id. */
  protected rowName(cells: Cell<WxTableFeatures, T, unknown>[], id: string): string {
    const title = this.titleCell(cells) ?? cells[0];
    const value = title?.getValue();
    return typeof value === 'string' || typeof value === 'number' ? String(value) : id;
  }

  // ---------- Actions ----------
  protected toggleSort(column: WxColumn<T>, event: MouseEvent): void {
    column.getToggleSortingHandler()?.(event);
  }

  protected sortFromSelect(event: Event): void {
    const [id, direction] = (event.target as HTMLSelectElement).value.split(':');
    this.tt().setSorting(id ? [{ id, desc: direction === 'desc' }] : []);
  }

  protected toggleAllPage(event: Event): void {
    this.tt().toggleAllPageRowsSelected((event.target as HTMLInputElement).checked);
  }

  protected setPageSize(event: Event): void {
    this.tt().setPagination({
      pageIndex: 0,
      pageSize: Number((event.target as HTMLSelectElement).value),
    });
  }

  protected removeFilter(id: string): void {
    this.table().setFilter(id, null);
  }

  protected async openFilter(column: WxColumn<T>, origin: EventTarget | null): Promise<void> {
    const field = this.fieldOf(column);
    const result = await this.popovers.open<{ value: unknown }>(WxFilterPopover, {
      origin: origin as HTMLElement,
      ariaLabel: this.i18n.t('ui.table.filterBy', { column: field.label }),
      data: field,
      autoFocus: EDITOR_FOCUS,
    });
    if (result) this.table().setFilter(column.id, result.value);
  }

  protected async openAllFilters(origin: EventTarget | null): Promise<void> {
    const result = await this.popovers.open<{ filters: { id: string; value: unknown }[] }>(
      WxFiltersPanel,
      {
        origin: origin as HTMLElement,
        ariaLabel: this.i18n.t('ui.table.filtersTitle'),
        autoFocus: EDITOR_FOCUS,
        data: this.filterableColumns().map((column) => this.fieldOf(column)),
      },
    );
    if (result) this.table().setFilters(result.filters);
  }

  protected openColumns(origin: EventTarget | null): void {
    const heading = this.i18n.t('ui.table.columnsTitle');
    void this.popovers.open(WxColumnsPanel, {
      origin: origin as HTMLElement,
      ariaLabel: heading,
      data: {
        heading,
        columns: this.hideableColumns().map((column) => ({
          id: column.id,
          label: columnLabel(column),
          visible: column.getIsVisible(),
          toggle: (visible: boolean) => column.toggleVisibility(visible),
        })),
      },
    });
  }

  private fieldOf(column: WxColumn<T>): WxFilterField {
    return {
      id: column.id,
      label: columnLabel(column),
      type: column.columnDef.meta!.filter!.type,
      options: filterOptions(this.table(), column),
      value: column.getFilterValue(),
      minLength: column.columnDef.meta?.filter?.minLength,
      maxLength: column.columnDef.meta?.filter?.maxLength,
    };
  }
}

export const WX_DATA_TABLE = [WxDataTable, WxCellTemplate, WxTableActions] as const;
