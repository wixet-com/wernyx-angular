import { QueryClient, provideTanStackQuery } from '@tanstack/angular-query-experimental';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { DataTablePlayground } from './data-table-playground';

/**
 * wx-data-table in local and server mode, with fake orders. It is the page the
 * table component tests run against (e2e/components/data-table.spec.ts).
 */
const meta: Meta<DataTablePlayground> = {
  title: 'Testing/Data table playground',
  component: DataTablePlayground,
  decorators: [applicationConfig({ providers: [provideTanStackQuery(new QueryClient())] })],
  parameters: { layout: 'padded' },
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<DataTablePlayground> = {};
