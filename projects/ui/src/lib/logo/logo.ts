import { Component, booleanAttribute, input } from '@angular/core';

/**
 * Wixet brand: the three dots of Cloudy's terminal on the dark
 * teal, the name and, if given, the product next to it.
 *
 *   <wx-logo product="console" />   ← symbol + "Wixet console"
 *   <wx-logo />                     ← symbol + "Wixet"
 *   <wx-logo compact />             ← only the symbol
 *
 * It uses the palette (--wx-*) and not the semantic tokens on purpose: a logo is
 * the same in every theme. The product is a proper name: it is not translated.
 */
@Component({
  selector: 'wx-logo',
  host: { class: 'inline-flex items-center gap-2.5' },
  template: `
    <span
      aria-hidden="true"
      class="grid size-8 shrink-0 place-items-center rounded-[0.625rem] bg-(--wx-teal-900)"
    >
      <!-- One dot and two copies with box-shadow: the same trick the website uses -->
      <span
        class="size-1.5 -translate-x-[0.45rem] rounded-full bg-(--wx-sky-500) shadow-[0.45rem_0_var(--wx-mint),0.9rem_0_#fff]"
      ></span>
    </span>
    @if (!compact()) {
      <span class="flex items-baseline gap-1.5 leading-none">
        <span class="text-[0.9375rem] font-bold tracking-tight text-heading">Wixet</span>
        @if (product(); as product) {
          <span class="text-[0.9375rem] font-medium text-fg-muted">{{ product }}</span>
        }
      </span>
    } @else {
      <span class="sr-only">Wixet {{ product() }}</span>
    }
  `,
})
export class WxLogo {
  readonly product = input<string>();
  readonly compact = input(false, { transform: booleanAttribute });
}
