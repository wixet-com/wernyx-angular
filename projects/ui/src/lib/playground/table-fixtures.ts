/*
 * FAKE data for the wx-data-table stories and tests.
 * ⚠ Only for stories and tests: components never import from here.
 */
import { normalize } from '../select/text-match';
import { isoDateOf, normalizeRange, type WxDateRange } from '../date/date-utils';
import type { WxTableRequest } from '@wernyx/ui/data-table';
import type { WxFilterOption, WxNumberRange } from '@wernyx/ui/data-table';

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'refunded';

export interface Order {
  id: string;
  customer: string;
  country: string;
  status: OrderStatus;
  total: number;
  items: number;
  created: string;
  express: boolean;
}

export const ORDER_STATUSES: readonly WxFilterOption[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'refunded', label: 'Refunded' },
];

const CUSTOMERS = [
  'Ana Gómez',
  'José Pérez',
  'Lucía Martín',
  'Marta Gil',
  'Luis Ruiz',
  'Carmen Díaz',
  'Pablo Sanz',
  'Elena Torres',
  'Jorge Navarro',
  'Sofía Romero',
  'Hugo Castro',
  'Irene Ortega',
];
const COUNTRIES = ['Spain', 'Portugal', 'France', 'Mexico', 'Chile', 'Argentina'];
const STATUSES: OrderStatus[] = ['pending', 'paid', 'shipped', 'refunded'];

/** Seeded pseudo-random generator: the same data on every load (stable tests). */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function makeOrders(count: number): Order[] {
  const random = seeded(42);
  const start = new Date(2026, 0, 1).getTime();
  return Array.from({ length: count }, (_, index) => {
    const created = new Date(start + Math.floor(random() * 270) * 86_400_000 + 9 * 3_600_000);
    return {
      id: `ORD-${String(1001 + index)}`,
      customer: CUSTOMERS[Math.floor(random() * CUSTOMERS.length)]!,
      country: COUNTRIES[Math.floor(random() * COUNTRIES.length)]!,
      status: STATUSES[Math.floor(random() * STATUSES.length)]!,
      total: Math.round(random() * 90_000) / 100 + 5,
      items: 1 + Math.floor(random() * 9),
      created: created.toISOString(),
      express: random() > 0.7,
    };
  });
}

export const ORDERS: readonly Order[] = makeOrders(240);

export interface OrdersPage {
  rows: Order[];
  total: number;
  nextCursor: string | null;
}

/**
 * Orders "API": sorts, filters and paginates as a server would, with a delay.
 * Accepts a page (pageIndex) or a cursor (here the cursor is the position as text).
 */
export function fakeFetchOrders(request: WxTableRequest, delay = 400): Promise<OrdersPage> {
  let rows = ORDERS.filter((order) => matches(order, request.filters));
  for (const sort of [...request.sorting].reverse()) {
    const key = sort.id as keyof Order;
    rows = [...rows].sort((a, b) => {
      const result = a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0;
      return sort.desc ? -result : result;
    });
  }
  const start =
    request.cursor !== null ? Number(request.cursor) : request.pageIndex * request.pageSize;
  const end = start + request.pageSize;
  const page: OrdersPage = {
    rows: rows.slice(start, end),
    total: rows.length,
    nextCursor: end < rows.length ? String(end) : null,
  };
  return new Promise((resolve) => setTimeout(() => resolve(page), delay));
}

function matches(order: Order, filters: Readonly<Record<string, unknown>>): boolean {
  return Object.entries(filters).every(([id, value]) => {
    const data = order[id as keyof Order];
    switch (id) {
      case 'customer':
      case 'country':
      case 'id':
        return normalize(String(data)).includes(normalize(String(value)));
      case 'status':
        return (value as string[]).includes(String(data));
      case 'total':
      case 'items': {
        const [min, max] = value as WxNumberRange;
        return (
          (min === null || (data as number) >= min) && (max === null || (data as number) <= max)
        );
      }
      case 'created': {
        const range = normalizeRange(value as WxDateRange);
        const day = isoDateOf(data);
        return !!day && (!range?.from || day >= range.from) && (!range?.to || day <= range.to);
      }
      case 'express':
        return data === value;
      default:
        return true;
    }
  });
}
