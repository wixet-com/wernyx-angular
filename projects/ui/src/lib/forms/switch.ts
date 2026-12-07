import { Component, booleanAttribute, input, model, output } from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';

/**
 * Switch. Built on <button role="switch"> and not on a checkbox:
 *  - role="switch" + aria-checked is exactly what a screen reader
 *    expects from a switch ("on / off").
 *  - A <button> is already focusable and responds to Space/Enter without extra code.
 *  - The previous version drew the knob with ::before on an <input>, something
 *    not every browser renders.
 *
 *   <label class="inline-flex items-center gap-3">
 *     <button wxSwitch [(checked)]="notify"></button> Notify me when it finishes
 *   </label>
 */
@Component({
  selector: 'button[wxSwitch]',
  host: {
    type: 'button', // without this, inside a <form> it would submit
    role: 'switch',
    '[attr.aria-checked]': 'checked()',
    '(click)': 'checked.set(!checked())',
    '[disabled]': 'disabled()',
    '[attr.name]': 'name() || null',
    '(blur)': 'touch.emit()',
    class:
      'inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-focus/30',
    '[class.bg-primary]': 'checked()',
    '[class.bg-border-strong]': '!checked()',
  },
  template: `
    <span
      aria-hidden="true"
      class="size-5 rounded-full bg-white shadow transition-transform duration-200"
      [class.translate-x-5]="checked()"
    ></span>
  `,
})
export class WxSwitch implements FormCheckboxControl {
  readonly checked = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly name = input('');
  readonly touch = output<void>();
}
