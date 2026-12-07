import { Component, inject, input, signal } from '@angular/core';
import { I18n } from '../i18n';
import { Check as LucideCheck, Copy as LucideCopy } from 'lucide';
import { WxIcon } from '../icon/icon';

/**
 * Button to copy an identifier to the clipboard (IDs, ARN…), as in
 * cloud consoles. It confirms with a ✓ for 2 s and announces it to the screen reader.
 *
 *   <span class="font-mono">{{ video.id }}</span>
 *   <button [wxCopy]="video.id" [label]="'orders.copyId' | t"></button>
 */
@Component({
  selector: 'button[wxCopy]',
  imports: [WxIcon],
  host: {
    type: 'button',
    '[attr.aria-label]': 'label() || i18n.t("ui.copy.copy")',
    '[attr.title]': 'label() || i18n.t("ui.copy.copy")',
    '(click)': 'copy()',
    class:
      'inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-fg-muted outline-none ' +
      'transition-colors hover:bg-surface-muted hover:text-fg focus-visible:ring-3 focus-visible:ring-focus/30',
  },
  template: `
    <svg
      aria-hidden="true"
      [wxIcon]="copied() ? check : copyIcon"
      class="size-3.5"
      [class.text-success]="copied()"
    ></svg>
    <!-- Screen reader announcement: the button does not change its name -->
    <span class="sr-only" aria-live="polite">{{ copied() ? i18n.t('ui.copy.copied') : '' }}</span>
  `,
})
export class WxCopyButton {
  readonly value = input.required<string>({ alias: 'wxCopy' });
  /** Accessible name ("Copy video ID"). By default, "Copy". */
  readonly label = input<string>();

  protected readonly i18n = inject(I18n);
  protected readonly copied = signal(false);
  protected readonly copyIcon = LucideCopy;
  protected readonly check = LucideCheck;
  private timer?: ReturnType<typeof setTimeout>;

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.value());
      this.copied.set(true);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.copied.set(false), 2_000);
    } catch {
      // Clipboard not available (insecure context or permission denied): do nothing.
    }
  }
}
