import { Component, computed, input } from '@angular/core';
import { variants } from '../variants/variants';

export type WxTone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger';

// Soft background + text in the same tone: easy to read and does not compete with buttons.
const badgeStyles = variants({
  base: 'inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-xs font-semibold',
  variants: {
    tone: {
      neutral: 'bg-surface-muted text-fg-muted',
      brand: 'bg-primary-soft text-primary',
      info: 'bg-info-soft text-info',
      success: 'bg-success-soft text-success',
      warning: 'bg-warning-soft text-warning',
      danger: 'bg-danger-soft text-danger',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

/** <wx-badge tone="success">Completed</wx-badge> */
@Component({
  selector: 'wx-badge',
  host: { '[class]': 'classes()' },
  template: `<ng-content />`,
})
export class WxBadge {
  readonly tone = input<WxTone>('neutral');
  protected readonly classes = computed(() => badgeStyles({ tone: this.tone() }));
}
