import { Component, computed, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxStatus } from '../status/status';
import { WX_TABLE, type WxSort } from './table';

const ROWS = [
  { id: 'a', name: 'Interviews', videos: 12, size: 1.8, status: 'online' as const },
  { id: 'b', name: 'Onboarding', videos: 3, size: 0.4, status: 'processing' as const },
  { id: 'c', name: 'Demo calls', videos: 27, size: 5.2, status: 'error' as const },
];

@Component({
  selector: 'story-table',
  imports: [WX_TABLE, WxStatus],
  template: `
    <div wxTableContainer class="max-w-2xl">
      <table wxTable>
        <thead>
          <tr>
            <th wxSortHeader="name" [(sort)]="sort">Name</th>
            <th wxSortHeader="videos" class="wx-num" [(sort)]="sort">Videos</th>
            <th class="wx-num">Size (GB)</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.id) {
            <tr>
              <td class="font-semibold text-heading">{{ row.name }}</td>
              <td class="wx-num">{{ row.videos }}</td>
              <td class="wx-num">{{ row.size }}</td>
              <td>
                <wx-status [status]="row.status">{{ row.status }}</wx-status>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
class TableDemo {
  protected readonly sort = signal<WxSort | null>({ key: 'name', direction: 'asc' });
  /** The table does not sort: its user does (here in memory; in the app, the API). */
  protected readonly rows = computed(() => {
    const sort = this.sort();
    if (!sort) return ROWS;
    const key = sort.key as 'name' | 'videos';
    const sign = sort.direction === 'asc' ? 1 : -1;
    return [...ROWS].sort((a, b) => (a[key] > b[key] ? sign : a[key] < b[key] ? -sign : 0));
  });
}

/** Table on a native <table>, with sortable headers (aria-sort). Fictitious data. */
const meta: Meta<TableDemo> = { title: 'UI/Table', component: TableDemo };
export default meta;
export const Sortable: StoryObj<TableDemo> = {};
