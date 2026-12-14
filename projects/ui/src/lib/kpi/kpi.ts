import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import {
  Minus as LucideMinus,
  TrendingDown as LucideTrendingDown,
  TrendingUp as LucideTrendingUp,
} from 'lucide';
import { I18n } from '../i18n/i18n';
import { WxIcon } from '../icon/icon';
import { WxSkeletonDirective } from '../skeleton/skeleton';

/**
 * Key indicator of a dashboard: what is measured, the figure and how it has changed.
 *
 *   <wx-kpi
 *     [label]="'dashboard.orders' | t"
 *     [value]="stats.videos()"
 *     [delta]="stats.videosChange()"          ← 0.12 = +12 %
 *     [deltaLabel]="'dashboard.vsLastMonth' | t"
 *     [loading]="stats.loading()"
 *   >
 *     <wx-chart [options]="sparkline(stats.daily())" [label]="…" class="h-12" />  ← optional
 *   </wx-kpi>
 *
 * - `value`: a number is formatted with the language (1,234); a text is rendered as is
 *   ("4 h 12 min", "97.2 %"). null = no data (—).
 * - The change has an arrow and a sign besides the color (never color alone).
 *   `positive="down"` when going down is good (errors, latency, cost).
 * - Only real figures from the API (design-system.md, "Every visible value is real"): if there is no previous period, no `delta`.
 */
@Component({
  selector: 'wx-kpi',
  imports: [WxIcon, WxSkeletonDirective],
  host: {
    role: 'group',
    '[attr.aria-labelledby]': 'labelId',
    '[attr.aria-busy]': 'loading() || null',
    class: 'flex min-w-0 flex-col rounded-card border border-border bg-surface p-5 shadow-card',
  },
  template: `
    <p [id]="labelId" class="m-0 truncate text-sm font-semibold text-fg-muted">{{ label() }}</p>
    <p
      class="m-0 mt-2 truncate text-2xl font-bold tracking-tight text-heading tabular-nums"
      [wxSkeleton]="loading() && '1.234'"
    >
      {{ loading() ? '' : display() }}
    </p>
    @if (delta() !== null && delta() !== undefined && !loading()) {
      <p class="m-0 mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs">
        <span class="inline-flex items-center gap-1 font-semibold tabular-nums" [class]="tone()">
          <svg [wxIcon]="trendIcon()" aria-hidden="true" class="size-3.5"></svg>
          {{ deltaText() }}
        </span>
        @if (deltaLabel()) {
          <span class="text-fg-muted">{{ deltaLabel() }}</span>
        }
      </p>
    } @else if (hint() && !loading()) {
      <p class="m-0 mt-1.5 text-xs text-fg-muted">{{ hint() }}</p>
    }
    <!-- Sparkline or other detail: at the bottom, filling the rest of the card -->
    <div class="mt-auto pt-3 empty:hidden"><ng-content /></div>
  `,
})
export class WxKpi {
  readonly label = input.required<string>();
  readonly value = input<number | string | null>(null);
  /** Change as a fraction: 0.12 = +12 %, -0.05 = −5 %. */
  readonly delta = input<number | null>();
  /** What it is compared with ("vs. previous month"). */
  readonly deltaLabel = input<string>();
  /** Which direction is good: 'up' (revenue), 'down' (errors), 'none' (informative only). */
  readonly positive = input<'up' | 'down' | 'none'>('up');
  /** Supporting text when there is no change ("Last 30 days"). */
  readonly hint = input<string>();
  readonly loading = input(false, { transform: booleanAttribute });

  private readonly i18n = inject(I18n);
  private static nextId = 0;
  protected readonly labelId = `wx-kpi-${WxKpi.nextId++}`;

  protected readonly display = computed(() => {
    const value = this.value();
    if (value === null || value === '') return '—';
    return typeof value === 'number' ? this.i18n.formatNumber(value) : value;
  });

  private readonly direction = computed(() => {
    const delta = this.delta() ?? 0;
    // Below 0.05 % it rounds to 0: an arrow makes no sense.
    return Math.abs(delta) < 0.0005 ? 0 : Math.sign(delta);
  });

  protected readonly deltaText = computed(() =>
    this.i18n.formatNumber(this.delta() ?? 0, {
      style: 'percent',
      maximumFractionDigits: 1,
      signDisplay: 'exceptZero',
    }),
  );

  protected readonly trendIcon = computed(
    () => [LucideTrendingDown, LucideMinus, LucideTrendingUp][this.direction() + 1],
  );

  protected readonly tone = computed(() => {
    const direction = this.direction();
    const positive = this.positive();
    if (direction === 0 || positive === 'none') return 'text-fg-muted';
    const good = direction > 0 === (positive === 'up');
    return good ? 'text-success' : 'text-danger';
  });
}
