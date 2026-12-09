import { QueryClient, provideTanStackQuery } from '@tanstack/angular-query-experimental';
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import {
  CursorOrdersTable,
  LocalOrdersTable,
  ServerOrdersTable,
} from '../src/lib/playground/orders-table';

/**
 * wx-data-table (TanStack Table): sorting and filtering from the headers (text, number,
 * options, dates, yes/no), chips, selection with bulk actions, visible columns,
 * local / server / cursor pagination and cards on a phone. Fictitious data.
 *
 * Try the phone view with Storybook's viewport selector.
 */
const meta: Meta = {
  title: 'UI/Data table',
  decorators: [
    applicationConfig({ providers: [provideTanStackQuery(new QueryClient())] }),
    moduleMetadata({ imports: [LocalOrdersTable, ServerOrdersTable, CursorOrdersTable] }),
  ],
  parameters: { layout: 'padded' },
};
export default meta;

type Story = StoryObj;
const story = (template: string): Story => ({ render: () => ({ template }) });

/** The 240 orders in memory: TanStack sorts, filters and paginates. */
export const Local = story(`<story-orders-local />`);
/** The "API" sorts, filters and paginates; the table only sends the request (mode: 'server'). */
export const Server = story(`<story-orders-server />`);
/** Cursor pagination: only previous / next. */
export const Cursor = story(`<story-orders-cursor />`);
export const Loading = story(`<story-orders-server stuck />`);
export const Failed = story(`<story-orders-server broken />`);
export const Empty = story(`<story-orders-local empty />`);
