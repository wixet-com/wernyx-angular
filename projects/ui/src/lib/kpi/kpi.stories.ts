import { Component, input } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxChart } from '@wernyx/ui/chart';
import { sparklineOptions } from '@wernyx/ui/chart';
import { DAILY_REQUESTS } from '../playground/chart-fixtures';
import { WxKpi } from './kpi';

const LAST_30 = DAILY_REQUESTS.slice(-30);

@Component({
  selector: 'story-kpis',
  imports: [WxKpi, WxChart],
  template: `
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <wx-kpi
        label="Requests"
        [value]="48210"
        [delta]="0.124"
        deltaLabel="vs. previous 30 days"
        [loading]="loading()"
      >
        <wx-chart [options]="trend" label="Requests, last 30 days" class="h-12" />
      </wx-kpi>
      <wx-kpi
        label="Failed videos"
        [value]="42"
        [delta]="-0.31"
        positive="down"
        deltaLabel="vs. previous 30 days"
        [loading]="loading()"
      />
      <wx-kpi
        label="Average latency"
        value="1.8 s"
        [delta]="0.06"
        positive="down"
        deltaLabel="vs. last week"
        [loading]="loading()"
      />
      <wx-kpi label="Storage" value="312 GB" hint="Across all collections" [loading]="loading()" />
    </div>
  `,
})
class Kpis {
  readonly loading = input(false);
  protected readonly trend = sparklineOptions(
    LAST_30.map((d) => d.emotions),
    'Requests',
    LAST_30.map((d) => d.day),
  );
}

/**
 * Key figures of a dashboard. The change has arrow + sign + color; with
 * `positive="down"` going down is good (errors, latency). Optional sparkline with wx-chart.
 */
const meta: Meta<Kpis> = {
  title: 'UI/KPI',
  component: Kpis,
  parameters: { layout: 'padded' },
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<Kpis> = {};
export const Loading: StoryObj<Kpis> = { args: { loading: true } };
