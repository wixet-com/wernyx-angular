/**
 * ECharts theme taken from the tokens of the active theme (styles/themes.css).
 *
 * ECharts renders to canvas/SVG and does not understand `var(--ui-…)`: we read the
 * already resolved values with getComputedStyle and build its theme object. When
 * switching light/dark it is read again and applied with chart.setTheme().
 */

/** The tokens the theme uses, already resolved to colors. */
export interface WxChartTokens {
  series: string[];
  fg: string;
  fgMuted: string;
  heading: string;
  border: string;
  borderStrong: string;
  surface: string;
  surfaceSolid: string;
  surfaceMuted: string;
  primary: string;
  fontFamily: string;
}

const SERIES_COUNT = 8;

export function readChartTokens(element: Element): WxChartTokens {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(`--ui-${name}`).trim();
  return {
    series: Array.from({ length: SERIES_COUNT }, (_, i) => token(`chart-${i + 1}`)),
    fg: token('fg'),
    fgMuted: token('fg-muted'),
    heading: token('heading'),
    border: token('border'),
    borderStrong: token('border-strong'),
    surface: token('surface'),
    surfaceSolid: token('surface-solid'),
    surfaceMuted: token('surface-muted'),
    primary: token('primary'),
    fontFamily: style.fontFamily,
  };
}

/**
 * Dates and numbers with Intl in the interface language (Spanish: "2.500", "23 ago 2026"):
 * ECharts formats them its own way ("2,500", "2026-08-23 00:00:00").
 */
function intlFormatters(locale: string) {
  const numbers = new Intl.NumberFormat(locale);
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  return {
    number: (value: unknown) => (typeof value === 'number' ? numbers.format(value) : String(value)),
    // Midnight = the data point is for a whole day: no time.
    date: ({ value }: { value: unknown }) => {
      const date = new Date(value as number);
      const midnight = date.getHours() === 0 && date.getMinutes() === 0;
      return (midnight ? day : dateTime).format(date);
    },
  };
}

export function chartTheme(t: WxChartTokens, locale: string) {
  const format = intlFormatters(locale);
  // Sober axes, like Taiga: no line on the value axis, thin grid and
  // labels in the secondary gray. The data is what carries color.
  const axis = {
    axisLine: { show: true, lineStyle: { color: t.borderStrong } },
    axisTick: { show: false },
    // If they do not fit (phone), ECharts hides the overlapping ones instead of piling them up.
    axisLabel: { color: t.fgMuted, hideOverlap: true },
    splitLine: { lineStyle: { color: t.border } },
    nameTextStyle: { color: t.fgMuted },
  };
  const valueAxis = {
    ...axis,
    axisLine: { show: false },
    axisLabel: { ...axis.axisLabel, formatter: format.number },
  };

  return {
    color: t.series,
    backgroundColor: 'transparent',
    textStyle: { fontFamily: t.fontFamily, color: t.fg },
    title: {
      textStyle: { color: t.heading, fontSize: 14, fontWeight: 600 },
      subtextStyle: { color: t.fgMuted },
    },
    // Grid flush with the edges: the spacing comes from the card that contains it.
    // ECharts 6 already leaves room for the axis labels (outerBounds).
    grid: { left: 8, right: 8, top: 40, bottom: 8 },
    // If it does not fit on one line (phone), it wraps to the next one.
    legend: {
      top: 0,
      left: 0,
      icon: 'roundRect',
      itemWidth: 12,
      itemHeight: 12,
      itemGap: 16,
      textStyle: { color: t.fg },
      inactiveColor: t.borderStrong,
    },
    tooltip: {
      backgroundColor: t.surfaceSolid,
      borderColor: t.border,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: t.fg, fontSize: 13 },
      valueFormatter: format.number,
      extraCssText: 'border-radius: 0.625rem; box-shadow: var(--ui-shadow-popup);',
      axisPointer: {
        lineStyle: { color: t.borderStrong },
        crossStyle: { color: t.borderStrong },
        shadowStyle: { color: t.surfaceMuted, opacity: 0.6 },
      },
    },
    categoryAxis: axis,
    timeAxis: { ...axis, axisPointer: { label: { formatter: format.date } } },
    valueAxis,
    logAxis: valueAxis,
    line: { symbol: 'circle', symbolSize: 6, showSymbol: false, lineStyle: { width: 2 } },
    // Data labels without the outline ECharts adds by default (it looks dirty in dark mode).
    label: { color: t.fg, textBorderWidth: 0 },
    bar: {
      itemStyle: { borderRadius: [4, 4, 0, 0] },
      barMaxWidth: 40,
      label: { color: t.fg, textBorderWidth: 0 },
    },
    // The gap between slices has the surface color, not fixed white.
    pie: { itemStyle: { borderColor: t.surface, borderWidth: 2 } },
    gauge: {
      axisLine: { lineStyle: { color: [[1, t.surfaceMuted]] } },
      progress: { itemStyle: { color: t.primary } },
      axisLabel: { color: t.fgMuted },
      detail: { color: t.heading },
      title: { color: t.fgMuted },
    },
    radar: {
      axisName: { color: t.fgMuted },
      splitLine: { lineStyle: { color: t.border } },
      splitArea: { show: false },
      axisLine: { lineStyle: { color: t.border } },
    },
    dataZoom: {
      borderColor: t.border,
      textStyle: { color: t.fgMuted },
      fillerColor: 'transparent',
      handleStyle: { color: t.surfaceSolid, borderColor: t.borderStrong },
      moveHandleStyle: { color: t.borderStrong },
      dataBackground: {
        lineStyle: { color: t.borderStrong },
        areaStyle: { color: t.surfaceMuted },
      },
    },
    visualMap: { textStyle: { color: t.fgMuted } },
    calendar: {
      itemStyle: { color: 'transparent', borderColor: t.border },
      splitLine: { lineStyle: { color: t.borderStrong } },
      dayLabel: { color: t.fgMuted },
      monthLabel: { color: t.fgMuted },
      yearLabel: { color: t.fgMuted },
    },
  };
}
