import { Component, Directive, input } from '@angular/core';

/**
 * Header of a block of resources within a page: "Videos (12)" with
 * description and actions (filters, refresh…) on the right.
 *
 *   <wx-resource-header heading="Videos" [count]="'12'" description="…">
 *     <wx-refresh wxResourceActions … />
 *   </wx-resource-header>
 *
 * `count` arrives already formatted: "12", or "25+" if there are more pages not loaded.
 * Never a made-up total: if the API gives no totals, what is loaded is counted.
 */
@Component({
  selector: 'wx-resource-header',
  host: { class: 'flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between' },
  template: `
    <div class="min-w-0">
      <h2 class="m-0 text-lg font-semibold" [id]="headingId()">
        {{ heading() }}
        @if (count() !== null && count() !== undefined) {
          <span class="font-normal text-fg-muted tabular-nums">({{ count() }})</span>
        }
      </h2>
      @if (description()) {
        <p class="m-0 mt-1 text-sm text-fg-muted">{{ description() }}</p>
      }
    </div>
    <div class="flex flex-wrap items-end gap-3 empty:hidden">
      <ng-content select="[wxResourceActions]" />
    </div>
  `,
})
export class WxResourceHeader {
  readonly heading = input.required<string>();
  readonly count = input<string | null>();
  readonly description = input<string>();
  /** id of the <h2>, for the section's aria-labelledby. */
  readonly headingId = input<string>();
}

@Directive({ selector: '[wxResourceActions]' })
export class WxResourceActions {}

/** "12" or "25+" (there are more pages not loaded). */
export function formatLoadedCount(loaded: number, hasMore: boolean): string {
  return hasMore ? `${loaded}+` : `${loaded}`;
}
