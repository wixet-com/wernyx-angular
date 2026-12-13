import { Component, Directive, booleanAttribute, computed, input } from '@angular/core';
import { injectQuery, keepPreviousData } from '@tanstack/angular-query-experimental';
import { WxBadge } from '../badge/badge';
import { WxButton } from '../button/button';
import { WX_DATA_TABLE } from '@wernyx/ui/data-table';
import { injectDataTable, wxColumns, type WxTableRequest } from '@wernyx/ui/data-table';
import { ORDERS, ORDER_STATUSES, fakeFetchOrders, type Order } from './table-fixtures';

const col = wxColumns<Order>();

/** Example columns: one of each filter type. Outside the component = stable reference. */
export const ORDER_COLUMNS = [
  col.accessor('id', {
    header: 'Order',
    meta: { filter: { type: 'text' }, mobile: 'hidden' },
  }),
  col.accessor('customer', {
    header: 'Customer',
    meta: { filter: { type: 'text' }, mobile: 'title' },
  }),
  col.accessor('country', { header: 'Country', meta: { filter: { type: 'select' } } }),
  col.accessor('status', {
    header: 'Status',
    meta: { filter: { type: 'multiSelect', options: ORDER_STATUSES } },
  }),
  col.accessor('total', {
    header: 'Total',
    cell: (context) =>
      new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR' }).format(
        context.getValue(),
      ),
    meta: { filter: { type: 'number' }, align: 'end' },
  }),
  col.accessor('items', { header: 'Items', meta: { align: 'end', format: 'number' } }),
  col.accessor('created', {
    header: 'Created',
    meta: { filter: { type: 'date' }, format: 'date' },
  }),
  col.accessor('express', {
    header: 'Express',
    cell: (context) => (context.getValue() ? 'Yes' : 'No'),
    meta: { filter: { type: 'boolean' } },
  }),
];

const TONES = {
  pending: 'warning',
  paid: 'info',
  shipped: 'success',
  refunded: 'neutral',
} as const;

type Mode = 'local' | 'server' | 'cursor';

/** Orders table + query. `mode` is fixed: the table is created with it. */
function injectOrders(mode: Mode, flags: OrdersTableBase) {
  // eslint-disable-next-line prefer-const
  let query: ReturnType<typeof injectOrdersQuery>;
  const orders = injectDataTable<Order>({
    columns: ORDER_COLUMNS,
    getRowId: (order) => order.id,
    selectable: true,
    initialSorting: [{ id: 'created', desc: true }],
    pageSize: 10,
    mode: mode === 'local' ? 'local' : 'server',
    paging: mode === 'cursor' ? 'cursor' : 'pages',
    data: () => (mode === 'local' ? (flags.empty() ? [] : ORDERS) : query.data()?.rows),
    rowCount: () => query.data()?.total,
    nextCursor: () => query.data()?.nextCursor,
  });
  query = injectOrdersQuery(mode, orders.request, flags);
  return {
    orders,
    query,
    loading: computed(() => query.isFetching()),
    failing: computed(() => query.isError()),
  };
}

/** Server mode recipe: the table request is part of the query key. */
function injectOrdersQuery(mode: Mode, request: () => WxTableRequest, flags: OrdersTableBase) {
  return injectQuery(() => ({
    queryKey: ['orders', mode, request()],
    queryFn: () =>
      flags.broken()
        ? Promise.reject(new Error('API down'))
        : flags.stuck()
          ? new Promise<never>(() => undefined)
          : fakeFetchOrders(request()),
    enabled: mode !== 'local' || flags.stuck() || flags.broken(),
    placeholderData: keepPreviousData,
    retry: false,
  }));
}

const TEMPLATE = `
  <wx-data-table
    [table]="data.orders"
    [label]="label()"
    [loading]="data.loading()"
    [error]="data.failing()"
    emptyHeading="No orders yet"
    emptyDescription="Orders appear here as soon as a customer buys something."
    (retry)="data.query.refetch()"
  >
    <ng-template wxCell="status" let-order>
      @let badge = statusBadge(order);
      <wx-badge [tone]="badge.tone">{{ badge.label }}</wx-badge>
    </ng-template>
    <div wxTableActions>
      <button wxButton type="button" size="s" appearance="secondary" iconStart="download">
        Export
      </button>
    </div>
  </wx-data-table>
`;

@Directive()
abstract class OrdersTableBase {
  readonly label = input('Orders');
  /** Simulates an empty list, an endless load or an error. */
  readonly empty = input(false, { transform: booleanAttribute });
  readonly stuck = input(false, { transform: booleanAttribute });
  readonly broken = input(false, { transform: booleanAttribute });

  protected statusBadge(order: Order) {
    const status = order.status;
    return {
      tone: TONES[status],
      label: ORDER_STATUSES.find((option) => option.value === status)?.label ?? status,
    };
  }
}

const IMPORTS = [WX_DATA_TABLE, WxBadge, WxButton];

/** FAKE orders, all 240 in memory. */
@Component({ selector: 'story-orders-local', imports: IMPORTS, template: TEMPLATE })
export class LocalOrdersTable extends OrdersTableBase {
  protected readonly data = injectOrders('local', this);
}

/** FAKE orders from an "API" that sorts, filters and paginates (with TanStack Query). */
@Component({ selector: 'story-orders-server', imports: IMPORTS, template: TEMPLATE })
export class ServerOrdersTable extends OrdersTableBase {
  protected readonly data = injectOrders('server', this);
}

/** The same "API", paginating by cursor (previous / next). */
@Component({ selector: 'story-orders-cursor', imports: IMPORTS, template: TEMPLATE })
export class CursorOrdersTable extends OrdersTableBase {
  protected readonly data = injectOrders('cursor', this);
}
