import { Directive } from '@angular/core';

/**
 * List of rows inside a block (Taiga's "cell list" pattern): for
 * resources that are opened (videos, users…), where each row is a link.
 *
 *   <ul wxList>
 *     <li><a wxListItem routerLink="…">…</a></li>
 *   </ul>
 *
 * When NOT to use it: data to compare by columns → table.
 */
@Directive({
  selector: '[wxList]',
  host: {
    class:
      'm-0 block list-none divide-y divide-border overflow-hidden rounded-card border border-border bg-surface p-0',
  },
})
export class WxList {}

@Directive({
  selector: '[wxListItem]',
  host: {
    class:
      'flex items-center gap-4 px-5 py-3.5 text-fg no-underline outline-none transition-colors ' +
      'hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus/30',
  },
})
export class WxListItem {}

export const WX_LIST = [WxList, WxListItem] as const;
