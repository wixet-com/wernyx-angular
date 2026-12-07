import { Component, input } from '@angular/core';
import { Inbox as LucideInbox } from 'lucide';
import { WxIcon, type WxIconInput } from '../icon/icon';

/**
 * Empty or "not available" state: icon, title, explanation and, if relevant, the
 * action that resolves it.
 *
 *   <wx-empty-state heading="No collections yet"
 *                   description="Create a collection to start uploading videos.">
 *     <button wxButton>Create collection</button>
 *   </wx-empty-state>
 *
 * Use it whenever a list is empty or a resource does not exist: never a
 * loose gray paragraph.
 */
@Component({
  selector: 'wx-empty-state',
  imports: [WxIcon],
  host: {
    class:
      'flex flex-col items-center rounded-card border border-dashed border-border-strong px-6 py-12 text-center',
  },
  template: `
    <span
      aria-hidden="true"
      class="grid size-12 place-items-center rounded-full bg-surface-muted text-fg-muted"
    >
      <svg [wxIcon]="icon()" class="size-6"></svg>
    </span>
    <h2 class="m-0 mt-4 text-base font-bold">{{ heading() }}</h2>
    @if (description()) {
      <p class="m-0 mt-1 max-w-sm text-sm text-fg-muted">{{ description() }}</p>
    }
    <div class="mt-5 flex flex-wrap justify-center gap-2 empty:hidden"><ng-content /></div>
  `,
})
export class WxEmptyState {
  readonly heading = input.required<string>();
  readonly description = input<string>();
  readonly icon = input<WxIconInput>(LucideInbox);
}
