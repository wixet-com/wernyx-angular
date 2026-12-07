import { Component, computed, input } from '@angular/core';
import {
  CircleCheck as LucideCircleCheck,
  CircleX as LucideCircleX,
  LoaderCircle as LucideLoaderCircle,
  TriangleAlert as LucideTriangleAlert,
} from 'lucide';
import { WxIcon } from '../icon/icon';

const KINDS = {
  online: { icon: LucideCircleCheck, classes: 'text-success', spin: false },
  processing: { icon: LucideLoaderCircle, classes: 'text-info', spin: true },
  warning: { icon: LucideTriangleAlert, classes: 'text-warning', spin: false },
  error: { icon: LucideCircleX, classes: 'text-danger', spin: false },
} as const;

export type WxStatusKind = keyof typeof KINDS;

/**
 * Status indicator (like the StatusIndicator of cloud consoles): icon and
 * text in the same tone. The text is required on purpose: color or icon
 * alone do not reach people who cannot tell colors apart, nor a screen reader.
 *
 *   <wx-status status="processing">Processing</wx-status>
 *
 * `processing` spins (except with "reduce motion").
 */
@Component({
  selector: 'wx-status',
  imports: [WxIcon],
  host: { '[class]': 'hostClasses()' },
  template: `
    <svg
      aria-hidden="true"
      [wxIcon]="kind().icon"
      class="size-4 shrink-0"
      [class.animate-spin]="kind().spin"
      [class.motion-reduce:animate-none]="kind().spin"
    ></svg>
    <ng-content />
  `,
})
export class WxStatus {
  readonly status = input<WxStatusKind>('online');
  protected readonly kind = computed(() => KINDS[this.status()]);
  protected readonly hostClasses = computed(
    () => `inline-flex items-center gap-1.5 text-sm font-medium ${this.kind().classes}`,
  );
}
