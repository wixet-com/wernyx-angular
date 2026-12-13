import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { EChartsType } from 'echarts/core';
import { I18n } from '@wernyx/ui';
import { WxSkeleton } from '@wernyx/ui';
import { WxTheme } from '@wernyx/ui';
import { withChartAria, type WxChartEvent, type WxChartOptions } from './chart-options';
import { chartTheme, readChartTokens } from './chart-theme';

type EchartsSetup = typeof import('./echarts-setup');

const ECHARTS_LOCALE = { en: 'EN', es: 'ES' } as const;

/**
 * Apache ECharts chart with the console theme.
 *
 *   <wx-chart [options]="sales()" [label]="'dashboard.sales' | t" class="h-80" />
 *
 * - `options` is the ECharts option as is (https://echarts.apache.org/en/option.html),
 *   without colors: the theme sets them (--ui-chart-* tokens), also in dark mode.
 * - It adapts to the size of its container (also when rotating the phone). Default
 *   height 18rem; change it with a class (`class="h-64"`).
 * - ECharts is downloaded with the first chart (dynamic import): it does not weigh on
 *   the initial load. Meanwhile, and with `loading`, a skeleton is shown.
 * - Accessible: role="img" with `label` + a generated description of the series
 *   and their first data points (or `description` if you give one). Always add a legend
 *   or labels: color cannot be the only way to tell the series apart.
 * - Without data, do not render empty axes: show a `wx-empty-state` instead.
 */
@Component({
  selector: 'wx-chart',
  imports: [WxSkeleton],
  host: {
    class: 'relative',
    '[attr.aria-busy]': 'pending() || null',
  },
  // In @layer components: this way a consumer utility (h-64) beats the default
  // height. Without a layer, the component style would always beat Tailwind.
  styles: `
    @layer components {
      :host {
        display: block;
        height: 18rem;
      }
    }
  `,
  template: `
    <div #surface class="absolute inset-0"></div>
    @if (pending()) {
      <wx-skeleton class="absolute inset-0 rounded-lg" />
    }
  `,
})
export class WxChart {
  readonly options = input.required<WxChartOptions>();
  /** Accessible name (what the chart's title would say). */
  readonly label = input.required<string>();
  /** Custom summary for screen readers instead of the generated one ("Sales grow 12%"). */
  readonly description = input<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  /** 'svg' (default: sharp and light on mobile) or 'canvas' (thousands of points). */
  readonly renderer = input<'svg' | 'canvas'>('svg');
  /** Click on a bar, point or slice (to navigate to the detail, filter…). */
  readonly itemClick = output<WxChartEvent>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly theme = inject(WxTheme);
  private readonly i18n = inject(I18n);

  private readonly echarts = signal<EchartsSetup | null>(null);
  private readonly chart = signal<EChartsType | null>(null);
  protected readonly pending = computed(() => this.loading() || !this.chart());

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      void import('./echarts-setup').then((echarts) => {
        if (!destroyRef.destroyed) this.echarts.set(echarts);
      });
    });

    // Create the instance. The language and the renderer are only chosen when creating it:
    // if they change, it is recreated.
    afterRenderEffect((onCleanup) => {
      const echarts = this.echarts();
      if (!echarts) return;
      const chart = echarts.init(this.surface().nativeElement, this.currentTheme(), {
        renderer: this.renderer(),
        locale: ECHARTS_LOCALE[this.i18n.locale()],
      });
      chart.on('click', (event) => this.itemClick.emit(event as WxChartEvent));
      const resize = new ResizeObserver(() => chart.resize());
      resize.observe(this.host);
      this.chart.set(chart);
      onCleanup(() => {
        resize.disconnect();
        chart.dispose();
        this.chart.set(null);
      });
    });

    // Data: notMerge so that removing a series really removes it.
    afterRenderEffect(() => {
      this.chart()?.setOption(withChartAria(this.options(), this.label(), this.description()), {
        notMerge: true,
      });
    });

    // Light/dark: the tokens are read again (the data-theme attribute is already set).
    // The language is not needed: changing it recreates the instance (above).
    afterRenderEffect(() => {
      this.theme.theme();
      this.chart()?.setTheme(this.currentTheme());
    });
  }

  private currentTheme() {
    return chartTheme(readChartTokens(this.host), this.i18n.intl());
  }
}
