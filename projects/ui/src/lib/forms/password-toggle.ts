import { Component, inject, input, signal } from '@angular/core';
import { I18n } from '../i18n/i18n';
import { Eye as LucideEye, EyeOff as LucideEyeOff } from 'lucide';
import { WxIcon } from '../icon/icon';

/**
 * "Eye" button to show or hide a password. It sits on top of the input,
 * inside a `relative` container, and receives the input by reference:
 *
 *   <div class="relative">
 *     <input wxInput #pwd type="password" class="pr-11" />
 *     <button [wxPasswordToggle]="pwd"></button>
 *   </div>
 *
 * It changes the `type` of the native input instead of duplicating state: the value, focus
 * and the password manager's autofill stay intact.
 * aria-pressed tells the screen reader whether the password is visible.
 */
@Component({
  selector: 'button[wxPasswordToggle]',
  imports: [WxIcon],
  host: {
    type: 'button',
    '[attr.aria-label]': 'i18n.t(visible() ? "ui.hidePassword" : "ui.showPassword")',
    '[attr.aria-pressed]': 'visible()',
    '(click)': 'toggle()',
    class:
      'absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg ' +
      'text-fg-muted outline-none transition-colors hover:bg-surface-muted hover:text-fg ' +
      'focus-visible:ring-3 focus-visible:ring-focus/30',
  },
  template: `<svg [wxIcon]="visible() ? eyeOff : eye" aria-hidden="true" class="size-4"></svg>`,
})
export class WxPasswordToggle {
  readonly target = input.required<HTMLInputElement>({ alias: 'wxPasswordToggle' });
  protected readonly i18n = inject(I18n);
  protected readonly visible = signal(false);
  protected readonly eye = LucideEye;
  protected readonly eyeOff = LucideEyeOff;

  protected toggle(): void {
    const next = !this.visible();
    this.visible.set(next);
    this.target().type = next ? 'text' : 'password';
  }
}
