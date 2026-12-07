// ECharts languages are published as UMD without types; the object is the registerLocale() one.
declare module 'echarts/i18n/*-obj.js' {
  const locale: Parameters<typeof import('echarts/core').registerLocale>[1];
  export default locale;
}
