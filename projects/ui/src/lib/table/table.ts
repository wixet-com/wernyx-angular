import { Component, Directive, computed, input, model } from '@angular/core';
import {
  ArrowDown as LucideArrowDown,
  ArrowUp as LucideArrowUp,
  ChevronsUpDown as LucideChevronsUpDown,
} from 'lucide';
import { WxIcon } from '../icon/icon';

/**
 * Table on the native <table> (screen readers and copy/paste work
 * on their own). For data that is COMPARED by columns; for resources that are opened,
 * wxList is better.
 *
 *   <div wxTableContainer>
 *     <table wxTable>
 *       <thead><tr><th wxSortHeader="name" [(sort)]="sort">Name</th><th class="wx-num">Videos</th></tr></thead>
 *       <tbody>@for (row of rows(); track row.id) { <tr><td>…</td><td class="wx-num">…</td></tr> }</tbody>
 *     </table>
 *   </div>
 *
 * `wx-num` right-aligns with tabular figures (numbers, amounts, short dates).
 */
@Directive({
  selector: 'table[wxTable]',
  host: {
    class:
      'w-full border-collapse text-left text-sm text-fg ' +
      '[&_th]:h-10 [&_th]:border-b [&_th]:border-border [&_th]:bg-surface-muted/60 [&_th]:px-4 ' +
      '[&_th]:text-xs [&_th]:font-semibold [&_th]:text-fg-muted ' +
      '[&_td]:border-b [&_td]:border-border [&_td]:px-4 [&_td]:py-3 ' +
      '[&_tbody_tr:last-child_td]:border-b-0 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-surface-muted/50 ' +
      '[&_.wx-num]:text-right [&_.wx-num]:tabular-nums',
  },
})
export class WxTable {}

/** Table frame: a bordered block with horizontal scroll if it does not fit (mobile). */
@Directive({
  selector: '[wxTableContainer]',
  host: { class: 'block overflow-x-auto rounded-card border border-border bg-surface' },
})
export class WxTableContainer {}

export type WxSortDirection = 'asc' | 'desc';
export interface WxSort {
  readonly key: string;
  readonly direction: WxSortDirection;
}

/**
 * Sortable header. The <th> has aria-sort (what the screen reader
 * announces) and a <button> inside (what is pressed). Cycle: asc → desc → asc.
 * The table does not sort by itself: `sort` is a model and its user sorts (or asks the API).
 */
@Component({
  selector: 'th[wxSortHeader]',
  imports: [WxIcon],
  host: { '[attr.aria-sort]': 'ariaSort()' },
  template: `
    <button
      type="button"
      class="-mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold outline-none transition-colors hover:text-fg focus-visible:ring-3 focus-visible:ring-focus/30"
      [class.text-fg]="active()"
      (click)="toggle()"
    >
      <ng-content />
      <svg [wxIcon]="icon()" class="size-3.5" aria-hidden="true"></svg>
    </button>
  `,
})
export class WxSortHeader {
  readonly key = input.required<string>({ alias: 'wxSortHeader' });
  readonly sort = model<WxSort | null>(null);

  protected readonly active = computed(() => this.sort()?.key === this.key());
  protected readonly ariaSort = computed(() =>
    this.active() ? (this.sort()!.direction === 'asc' ? 'ascending' : 'descending') : 'none',
  );
  protected readonly icon = computed(() =>
    !this.active()
      ? LucideChevronsUpDown
      : this.sort()!.direction === 'asc'
        ? LucideArrowUp
        : LucideArrowDown,
  );

  protected toggle(): void {
    const direction = this.active() && this.sort()!.direction === 'asc' ? 'desc' : 'asc';
    this.sort.set({ key: this.key(), direction });
  }
}

export const WX_TABLE = [WxTable, WxTableContainer, WxSortHeader] as const;
