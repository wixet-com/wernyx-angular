import { Component, Directive } from '@angular/core';
import {
  AccordionContent,
  AccordionGroup,
  AccordionPanel,
  AccordionTrigger,
} from '@angular/aria/accordion';
import { WxIcon } from '../icon/icon';

/*
 * ACCORDION = Angular Aria (behaviour) + these pieces (look), like WX_TABS.
 *
 * Aria handles aria-expanded / aria-controls, role="region", the keyboard
 * (arrows between headers, Home/End, Enter/Space) and sets `inert` on the
 * closed panels, which we hide with it.
 *
 *   <div ngAccordionGroup wxAccordion>
 *     <h3>                                           ← WAI-ARIA pattern: the button goes in a heading
 *       <button ngAccordionTrigger wxAccordionTrigger [panel]="billing">Billing</button>
 *     </h3>
 *     <div ngAccordionPanel wxAccordionPanel #billing="ngAccordionPanel">
 *       <ng-template ngAccordionContent>…</ng-template>   ← created when opened
 *     </div>
 *   </div>
 *
 * By default several can be open at once; `[multiExpandable]="false"` on the
 * group allows only one (FAQ). `[(expanded)]` on the button controls it
 * from outside. Use it for secondary content (FAQ, advanced
 * settings): what matters is not hidden.
 */

@Directive({
  selector: '[wxAccordion]',
  host: {
    // Separator BETWEEN items (above each heading except the first), not between
    // a heading and its panel. overflow-hidden: the hover stays inside the corners.
    class:
      'block overflow-hidden rounded-card border border-border bg-surface ' +
      '[&>:is(h2,h3,h4)]:m-0 [&>:is(h2,h3,h4):not(:first-child)]:border-t [&>:is(h2,h3,h4)]:border-border',
  },
})
export class WxAccordion {}

@Component({
  selector: 'button[wxAccordionTrigger]',
  imports: [WxIcon],
  host: {
    class:
      'group flex w-full cursor-pointer items-center gap-3 px-5 py-4 text-left text-sm font-semibold text-heading ' +
      'outline-none transition-colors hover:bg-surface-muted focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus/30 ' +
      'disabled:cursor-not-allowed disabled:opacity-50',
  },
  template: `
    <span class="min-w-0 flex-1"><ng-content /></span>
    <svg
      wxIcon="chevron-down"
      aria-hidden="true"
      class="size-4 shrink-0 text-fg-muted transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none"
    ></svg>
  `,
})
export class WxAccordionTrigger {}

@Directive({
  selector: '[wxAccordionPanel]',
  host: { class: 'block px-5 pb-5 text-sm text-fg [&[inert]]:hidden' },
})
export class WxAccordionPanel {}

/** Everything needed for an accordion in a single import. */
export const WX_ACCORDION = [
  AccordionGroup,
  AccordionTrigger,
  AccordionPanel,
  AccordionContent,
  WxAccordion,
  WxAccordionTrigger,
  WxAccordionPanel,
] as const;
