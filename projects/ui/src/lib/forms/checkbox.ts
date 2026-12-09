import {
  Component,
  ElementRef,
  booleanAttribute,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';

/**
 * NATIVE checkbox colored with `accent-color`. It is the simplest option:
 * keyboard, focus and screen reader work without writing anything, and the color
 * comes from the --ui-primary token, so it changes with the theme.
 *
 *   <wx-checkbox [(checked)]="keepVideo">Keep the video</wx-checkbox>
 */
@Component({
  selector: 'wx-checkbox',
  template: `
    <!-- The <label> wraps the input: clicking the text = clicking the box -->
    <label class="inline-flex cursor-pointer items-center gap-2.5 text-sm text-fg">
      <input
        type="checkbox"
        class="size-4 cursor-pointer accent-primary"
        [checked]="checked()"
        [disabled]="disabled()"
        [attr.name]="name() || null"
        (change)="checked.set(input.checked)"
        (blur)="touch.emit()"
        #input
      />
      <ng-content />
    </label>
  `,
})
export class WxCheckbox implements FormCheckboxControl {
  // model() = input + output in one: enables the "banana in a box" [(checked)]
  readonly checked = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly name = input('');
  readonly touch = output<void>();
  private readonly control = viewChild.required<ElementRef<HTMLInputElement>>('input');

  focus(options?: FocusOptions): void {
    this.control().nativeElement.focus(options);
  }
}
