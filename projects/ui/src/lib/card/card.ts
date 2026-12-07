import { Component, booleanAttribute, input } from '@angular/core';

/**
 * Content block (Taiga's "island"): an opaque surface on the canvas,
 * thin border and no shadow. It stands apart from the background by color, not elevation.
 *
 *   <wx-card>…</wx-card>
 *   <wx-card interactive>…</wx-card>   ← rises a little on hover
 */
@Component({
  selector: 'wx-card',
  host: {
    // Fixed classes in `class`; those that depend on an input in `[class]`.
    // Angular combines both, they do not override each other.
    class: 'block rounded-card border border-border bg-surface p-6 shadow-card',
    '[class]': 'interactive() ? interactiveClasses : ""',
  },
  template: `<ng-content />`,
})
export class WxCard {
  // booleanAttribute allows writing just `interactive` in the HTML (like a native attribute)
  readonly interactive = input(false, { transform: booleanAttribute });

  protected readonly interactiveClasses =
    'cursor-pointer transition-[border-color,box-shadow] duration-150 hover:border-border-strong hover:shadow-soft';
}
