import type {
  BarSeriesOption,
  FunnelSeriesOption,
  GaugeSeriesOption,
  HeatmapSeriesOption,
  LineSeriesOption,
  PieSeriesOption,
  RadarSeriesOption,
  ScatterSeriesOption,
} from 'echarts/charts';
import type {
  AriaComponentOption,
  CalendarComponentOption,
  DataZoomComponentOption,
  DatasetComponentOption,
  GridComponentOption,
  LegendComponentOption,
  MarkAreaComponentOption,
  MarkLineComponentOption,
  MarkPointComponentOption,
  RadarComponentOption,
  TitleComponentOption,
  TooltipComponentOption,
  VisualMapComponentOption,
} from 'echarts/components';
import type { ComposeOption, ECElementEvent } from 'echarts/core';

/**
 * ECharts options limited to what is registered in echarts-setup.ts: the editor
 * autocompletes only the series types wx-chart can render.
 * Reference for each option: https://echarts.apache.org/en/option.html
 *
 * Types only: importing from here does not put ECharts in the bundle.
 */
export type WxChartOptions = ComposeOption<
  | BarSeriesOption
  | FunnelSeriesOption
  | GaugeSeriesOption
  | HeatmapSeriesOption
  | LineSeriesOption
  | PieSeriesOption
  | RadarSeriesOption
  | ScatterSeriesOption
  | AriaComponentOption
  | CalendarComponentOption
  | DataZoomComponentOption
  | DatasetComponentOption
  | GridComponentOption
  | LegendComponentOption
  | MarkAreaComponentOption
  | MarkLineComponentOption
  | MarkPointComponentOption
  | RadarComponentOption
  | TitleComponentOption
  | TooltipComponentOption
  | VisualMapComponentOption
>;

/** What (itemClick) emits when an element is clicked: series, name, value, index… */
export type WxChartEvent = ECElementEvent;

/**
 * Enables the accessible description ECharts generates (series type and first
 * data points, in the chart's language) and prefixes it with the chart's name.
 * With `description`, that text is used as is instead of the generated one.
 */
export function withChartAria(
  options: WxChartOptions,
  label: string,
  description?: string,
): WxChartOptions {
  // ECharts replaces {title} and similar: braces in the name must not be interpreted.
  const name = label.replace(/[{}]/g, '');
  const aria = Array.isArray(options.aria) ? options.aria[0] : options.aria;
  return {
    ...options,
    aria: {
      enabled: true,
      ...aria,
      label: {
        general: { withTitle: `${name}.`, withoutTitle: `${name}.` },
        ...(description ? { description: `${name}. ${description}` } : {}),
        ...aria?.label,
      },
    },
  };
}

/**
 * Minimal line, without axes or grid, for the trend of a wx-kpi:
 *
 *   <wx-chart [options]="sparkline" [label]="…" class="h-12" />
 *   sparkline = sparklineOptions(daily.map((d) => d.count), 'Videos');
 *
 * `labels` (dates, months…) appear in the tooltip; without them, only the value.
 */
export function sparklineOptions(
  values: readonly number[],
  name: string,
  labels?: readonly string[],
): WxChartOptions {
  return {
    grid: { left: 0, right: 0, top: 2, bottom: 2 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'line' } },
    xAxis: {
      type: 'category',
      show: false,
      boundaryGap: false,
      data: [...(labels ?? values.map((_, i) => String(i + 1)))],
    },
    yAxis: { type: 'value', show: false, min: 'dataMin' },
    series: [{ name, type: 'line', smooth: true, areaStyle: { opacity: 0.12 }, data: [...values] }],
  };
}
