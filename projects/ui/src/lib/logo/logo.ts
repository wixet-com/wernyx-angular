import { Component, booleanAttribute, input } from '@angular/core';

/**
 * The brand symbol follows the active theme. The brand and product names
 * can be supplied by the app.
 *
 *   <wx-logo product="console" />   ← symbol + "Wernyx console"
 *   <wx-logo />                     ← symbol + "Wernyx"
 *   <wx-logo compact />             ← symbol with a visually hidden name
 */
@Component({
  selector: 'wx-logo',
  host: { class: 'inline-flex items-center gap-2.5' },
  template: `
    <span
      aria-hidden="true"
      class="size-9 shrink-0 bg-(image:--ui-logo-image) bg-contain bg-center bg-no-repeat"
    ></span>
    @if (!compact()) {
      <span class="flex flex-wrap items-baseline gap-x-1.5 leading-none">
        <span class="text-xl font-extrabold tracking-tight text-heading">{{ brand() }}</span>
        @if (product(); as product) {
          <span class="text-[0.9375rem] font-medium text-fg-muted">{{ product }}</span>
        }
      </span>
    } @else {
      <span class="sr-only">{{ brand() }} {{ product() }}</span>
    }
  `,
})
export class WxLogo {
  /** Brand name shown alongside the symbol. */
  readonly brand = input('Wernyx');
  readonly product = input<string>();
  readonly compact = input(false, { transform: booleanAttribute });
}
