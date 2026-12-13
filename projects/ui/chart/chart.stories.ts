import { Component, input, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxCard } from '@wernyx/ui';
import {
  DAILY_REQUESTS,
  MONTHLY_MINUTES,
  TOP_COLLECTIONS,
  VIDEO_STATUSES,
} from '../src/lib/playground/chart-fixtures';
import { WxChart } from './chart';
import type { WxChartEvent, WxChartOptions } from './chart-options';

const REQUESTS: WxChartOptions = {
  tooltip: { trigger: 'axis' },
  legend: {},
  xAxis: { type: 'time' },
  yAxis: { type: 'value' },
  dataZoom: [{ type: 'inside' }],
  series: [
    {
      name: 'Emotions',
      type: 'line',
      areaStyle: { opacity: 0.08 },
      data: DAILY_REQUESTS.map((d) => [d.day, d.emotions]),
    },
    {
      name: 'Transcription',
      type: 'line',
      data: DAILY_REQUESTS.map((d) => [d.day, d.transcription]),
    },
  ],
};

const MINUTES: WxChartOptions = {
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: {},
  dataset: { source: MONTHLY_MINUTES },
  xAxis: { type: 'category' },
  yAxis: { type: 'value' },
  series: [
    { name: 'Processed', type: 'bar', stack: 'total', encode: { x: 'month', y: 'processed' } },
    { name: 'Failed', type: 'bar', stack: 'total', encode: { x: 'month', y: 'failed' } },
  ],
};

const STATUSES: WxChartOptions = {
  tooltip: { trigger: 'item' },
  legend: {},
  series: [
    {
      name: 'Videos',
      type: 'pie',
      radius: ['50%', '75%'],
      center: ['50%', '58%'],
      label: { show: false },
      data: VIDEO_STATUSES,
    },
  ],
};

const COLLECTIONS: WxChartOptions = {
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { top: 8 },
  xAxis: { type: 'value' },
  yAxis: { type: 'category', inverse: true, data: TOP_COLLECTIONS.map((c) => c.name) },
  series: [
    {
      name: 'Videos',
      type: 'bar',
      itemStyle: { borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right' },
      data: TOP_COLLECTIONS.map((c) => c.videos),
    },
  ],
};

const SUCCESS: WxChartOptions = {
  series: [
    {
      name: 'Success rate',
      type: 'gauge',
      startAngle: 200,
      endAngle: -20,
      progress: { show: true, width: 14 },
      axisLine: { lineStyle: { width: 14 } },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      pointer: { show: false },
      detail: { formatter: '{value} %', fontSize: 28, offsetCenter: [0, '10%'] },
      title: { offsetCenter: [0, '45%'] },
      data: [{ name: 'last 30 days', value: 97.2 }],
    },
  ],
};

/** A chart inside its card, as it will appear in a dashboard. */
@Component({
  selector: 'story-chart-card',
  imports: [WxCard, WxChart],
  host: { class: 'block min-w-0' },
  template: `
    <wx-card>
      <h3 class="m-0 mb-3 text-sm font-semibold text-heading">{{ heading() }}</h3>
      <wx-chart
        [options]="options()"
        [label]="heading()"
        [loading]="loading()"
        [class]="height()"
        (itemClick)="itemClick.set($event)"
      />
      @if (itemClick(); as click) {
        <p data-testid="chart-click" class="m-0 mt-2 text-xs text-fg-muted">
          {{ click.seriesName }} · {{ click.name }}
        </p>
      }
    </wx-card>
  `,
})
class ChartCard {
  readonly heading = input.required<string>();
  readonly options = input.required<WxChartOptions>();
  readonly loading = input(false);
  readonly height = input('h-72');
  protected readonly itemClick = signal<WxChartEvent | null>(null);
}

@Component({
  selector: 'story-charts',
  imports: [ChartCard],
  template: `
    <div class="grid gap-4 lg:grid-cols-3">
      <story-chart-card
        class="lg:col-span-2"
        heading="Daily requests"
        [options]="requests"
        [loading]="loading()"
      />
      <story-chart-card
        heading="Success rate"
        [options]="success"
        [loading]="loading()"
        height="h-56"
      />
      <story-chart-card heading="Videos by status" [options]="statuses" [loading]="loading()" />
      <story-chart-card heading="Minutes per month" [options]="minutes" [loading]="loading()" />
      <story-chart-card heading="Top collections" [options]="collections" [loading]="loading()" />
    </div>
  `,
})
class Charts {
  readonly loading = input(false);
  protected readonly requests = REQUESTS;
  protected readonly minutes = MINUTES;
  protected readonly statuses = STATUSES;
  protected readonly collections = COLLECTIONS;
  protected readonly success = SUCCESS;
}

/**
 * Apache ECharts charts with the console theme (--ui-chart-* tokens,
 * light and dark). Change the window width: they resize on their own and on a
 * phone the legend wraps and the axes hide the labels that do not fit.
 */
const meta: Meta<Charts> = {
  title: 'UI/Chart',
  component: Charts,
  parameters: { layout: 'padded' },
  // manual axe: run by e2e/components/chart.spec.ts (two at once collide)
  globals: { a11y: { manual: true } },
};
export default meta;

export const Dashboard: StoryObj<Charts> = {};

export const Loading: StoryObj<Charts> = { args: { loading: true } };
