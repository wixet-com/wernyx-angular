import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxStatus } from '../status/status';
import { WX_LIST } from './list';

const meta: Meta = {
  title: 'UI/List',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [WX_LIST, WxStatus] })],
};
export default meta;

export const Rows: StoryObj = {
  render: () => ({
    props: {
      rows: [
        {
          name: 'interview-01.mp4',
          date: '3 Oct 2026, 12:00',
          status: 'online',
          label: 'Completed',
        },
        {
          name: 'demo-call.webm',
          date: '3 Oct 2026, 11:42',
          status: 'processing',
          label: 'Processing',
        },
        { name: 'onboarding.mov', date: '2 Oct 2026, 18:10', status: 'error', label: 'Error' },
      ],
    },
    template: `
      <ul wxList class="max-w-2xl">
        @for (row of rows; track row.name) {
          <li>
            <a wxListItem href="#">
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-semibold text-heading">{{ row.name }}</span>
                <span class="mt-0.5 block text-xs text-fg-muted">{{ row.date }}</span>
              </span>
              <wx-status [status]="row.status">{{ row.label }}</wx-status>
              <svg wxIcon="chevron-right" class="size-4 text-fg-muted" aria-hidden="true"></svg>
            </a>
          </li>
        }
      </ul>`,
  }),
};
