import { Component, booleanAttribute, computed, input, output } from '@angular/core';
import { slotVariants } from '../variants/variants';
import { TranslatePipe } from '../i18n/pipes';
import {
  CircleAlert as LucideCircleAlert,
  CircleCheck as LucideCircleCheck,
  Info as LucideInfo,
  TriangleAlert as LucideTriangleAlert,
  X as LucideX,
} from 'lucide';
import { WxIcon } from '../icon/icon';

export type WxNotificationTone = 'info' | 'success' | 'warning' | 'danger';

const ICONS = {
  info: LucideInfo,
  success: LucideCircleCheck,
  warning: LucideTriangleAlert,
  danger: LucideCircleAlert,
} as const;

// Soft tone background and the icon in the strong color; the text keeps
// the normal color so it reads well (red on pink is tiring in paragraphs).
const notificationStyles = slotVariants({
  slots: {
    root: 'flex items-start gap-3 rounded-control px-4 py-3 text-sm',
    icon: 'mt-px size-[1.125rem] shrink-0',
  },
  variants: {
    tone: {
      info: { root: 'bg-info-soft', icon: 'text-info' },
      success: { root: 'bg-success-soft', icon: 'text-success' },
      warning: { root: 'bg-warning-soft', icon: 'text-warning' },
      danger: { root: 'bg-danger-soft', icon: 'text-danger' },
    },
  },
  defaultVariants: { tone: 'info' },
});

/**
 * Inline notice (Taiga's `tui-notification`): tone icon, optional
 * title and description. For form errors, page states…
 *
 *   <wx-notification tone="danger" heading="Unable to sign in">
 *     Email or password is incorrect.
 *   </wx-notification>
 *
 *   <wx-notification tone="success" closable (closed)="hide()">Saved</wx-notification>
 *
 * Accessibility: `danger` and `warning` are announced with role="alert" (interrupts
 * the screen reader); `info` and `success` with role="status" (waits its turn).
 * If the notice is already on the page on load and is not urgent, pass role="none".
 */
@Component({
  selector: 'wx-notification',
  imports: [WxIcon, TranslatePipe],
  host: {
    '[class]': 'styles().root()',
    '[attr.role]': 'resolvedRole()',
  },
  template: `
    <svg [wxIcon]="iconFor()" aria-hidden="true" [class]="styles().icon()"></svg>
    <div class="min-w-0 flex-1">
      @if (heading()) {
        <p class="m-0 font-semibold text-heading">{{ heading() }}</p>
      }
      <!-- text-fg and not fg-muted: the secondary gray does not reach 4.5:1 on the tone backgrounds -->
      <div class="text-fg" [class.mt-0.5]="heading()">
        <ng-content />
      </div>
    </div>
    @if (closable()) {
      <button
        type="button"
        [attr.aria-label]="'ui.close' | t"
        class="-my-1 -mr-2 grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-fg-muted outline-none transition-colors hover:bg-fg/10 hover:text-fg focus-visible:ring-3 focus-visible:ring-focus/30"
        (click)="closed.emit()"
      >
        <svg [wxIcon]="closeIcon" aria-hidden="true" class="size-4"></svg>
      </button>
    }
  `,
})
export class WxNotification {
  readonly tone = input<WxNotificationTone>('info');
  readonly heading = input<string>();
  /** Shows the ✕. Hiding it is up to the consumer, listening to (closed). */
  readonly closable = input(false, { transform: booleanAttribute });
  /** Derived from the tone by default (see above). */
  readonly role = input<'alert' | 'status' | 'none'>();
  readonly closed = output<void>();

  protected readonly closeIcon = LucideX;
  protected readonly styles = computed(() => notificationStyles({ tone: this.tone() }));
  protected readonly iconFor = computed(() => ICONS[this.tone()]);
  protected readonly resolvedRole = computed(() => {
    const role =
      this.role() ?? (this.tone() === 'danger' || this.tone() === 'warning' ? 'alert' : 'status');
    return role === 'none' ? null : role;
  });
}
