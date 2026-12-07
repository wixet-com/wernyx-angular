/// <reference path="./echarts-locales.d.ts" />
import {
  BarChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  PieChart,
  RadarChart,
  ScatterChart,
} from 'echarts/charts';
import {
  AriaComponent,
  CalendarComponent,
  DataZoomComponent,
  DatasetComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  RadarComponent,
  TitleComponent,
  TooltipComponent,
  TransformComponent,
  VisualMapComponent,
} from 'echarts/components';
import { init as echartsInit, registerLocale, use } from 'echarts/core';
import { LabelLayout, UniversalTransition } from 'echarts/features';
import { CanvasRenderer, SVGRenderer } from 'echarts/renderers';
import LANG_ES from 'echarts/i18n/langES-obj.js';

/*
 * What wx-chart can render. This file is only loaded (dynamic import())
 * when the first chart appears: ECharts is not part of the initial load.
 *
 * We import piece by piece ("tree shaking") instead of `import * from 'echarts'`:
 * the whole package weighs ~1 MB. Need another type (sankey, treemap, map…)?
 * Add it here and to WxChartOptions (chart-options.ts); do not register modules
 * from a feature.
 */
use([
  BarChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  PieChart,
  RadarChart,
  ScatterChart,
  AriaComponent,
  CalendarComponent,
  DataZoomComponent,
  DatasetComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  RadarComponent,
  TitleComponent,
  TooltipComponent,
  TransformComponent,
  VisualMapComponent,
  LabelLayout,
  UniversalTransition,
  CanvasRenderer,
  SVGRenderer,
]);

// ECharts months, days and accessibility texts in Spanish ('EN' is built in).
registerLocale('ES', LANG_ES);

// A direct re-export lets Vite/Rolldown skip this module and drop
// its registrations when optimizing a package with sideEffects: false.
export const init: typeof echartsInit = (...args) => echartsInit(...args);
