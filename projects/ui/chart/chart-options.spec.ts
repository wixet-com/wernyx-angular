import { chartTheme, type WxChartTokens } from './chart-theme';
import { withChartAria } from './chart-options';

const TOKENS: WxChartTokens = {
  series: ['#111111', '#222222'],
  fg: '#fg',
  fgMuted: '#muted',
  heading: '#heading',
  border: '#border',
  borderStrong: '#strong',
  surface: '#surface',
  surfaceSolid: '#solid',
  surfaceMuted: '#soft',
  primary: '#primary',
  fontFamily: 'Manrope',
};

describe('withChartAria', () => {
  it('enables the generated description and prefixes it with the name', () => {
    const options = withChartAria({ series: [] }, 'Sales {year}');
    expect(options.aria).toEqual({
      enabled: true,
      label: { general: { withTitle: 'Sales year.', withoutTitle: 'Sales year.' } },
    });
    expect(options.series).toEqual([]);
  });

  it('with a custom description, uses it instead of the generated one', () => {
    const aria = withChartAria({}, 'Sales', 'Up 12%').aria as {
      label: { description: string };
    };
    expect(aria.label.description).toBe('Sales. Up 12%');
  });

  it('keeps what the option already has in aria (e.g. decal)', () => {
    const aria = withChartAria({ aria: { decal: { show: true } } }, 'Sales').aria as {
      decal: { show: boolean };
    };
    expect(aria.decal.show).toBe(true);
  });
});

describe('chartTheme', () => {
  it('uses the tokens: series, text, grid and tooltip', () => {
    const theme = chartTheme(TOKENS, 'es');
    expect(theme.color).toEqual(['#111111', '#222222']);
    expect(theme.textStyle).toEqual({ fontFamily: 'Manrope', color: '#fg' });
    expect(theme.valueAxis.splitLine.lineStyle.color).toBe('#border');
    expect(theme.valueAxis.axisLine.show).toBe(false);
    expect(theme.tooltip.backgroundColor).toBe('#solid');
    expect(theme.pie.itemStyle.borderColor).toBe('#surface');
  });

  it('formats numbers and dates in the interface language', () => {
    const theme = chartTheme(TOKENS, 'es');
    // In Spanish, 4-digit numbers have no thousands separator (RAE rule)
    expect(theme.valueAxis.axisLabel.formatter(2500)).toBe('2500');
    expect(theme.valueAxis.axisLabel.formatter(12500)).toBe('12.500');
    expect(theme.tooltip.valueFormatter(1234567)).toBe('1.234.567');
    const label = theme.timeAxis.axisPointer.label.formatter;
    expect(label({ value: new Date(2026, 7, 23).getTime() })).toBe('23 ago 2026');
    expect(label({ value: new Date(2026, 7, 23, 14, 5).getTime() })).toBe('23 ago 2026, 14:05');
  });
});
