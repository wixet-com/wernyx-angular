// Optimized consumption regression: importing the module without tree shaking is not enough.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { build } from 'vite';

test('the optimized consumer keeps SVG registration, series and Spanish locale', async () => {
  const directory = resolve('dist/ui/fesm2022');
  const setup = (await readdir(directory)).find((file) => /echarts-setup.*\.mjs$/.test(file));
  assert.ok(setup, 'build UI before checking its packaging');
  const entry = '\0wernyx-chart-consumer';
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [
      {
        name: 'wernyx-chart-consumer',
        resolveId(id) {
          if (
            id === 'virtual:wernyx-chart-consumer' ||
            id.endsWith('/virtual:wernyx-chart-consumer')
          )
            return entry;
        },
        load(id) {
          if (id === entry)
            return `export { init } from ${JSON.stringify(resolve(directory, setup))}`;
        },
      },
    ],
    build: {
      write: false,
      minify: false,
      target: 'es2022',
      lib: { entry: 'virtual:wernyx-chart-consumer', formats: ['es'], fileName: 'chart-consumer' },
      rolldownOptions: { output: { codeSplitting: false } },
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((bundle) => bundle.output);
  const chunk = outputs.find((output) => output.type === 'chunk' && output.isEntry);
  assert.ok(chunk, 'Vite must generate the optimized consumer');
  const temporary = await mkdtemp(
    join(existsSync('/tmp/opencode') ? '/tmp/opencode' : tmpdir(), 'wx-chart-pack-'),
  );
  let chart;
  try {
    const file = join(temporary, 'consumer.mjs');
    await writeFile(file, chunk.code);
    const consumer = await import(pathToFileURL(file).href);
    chart = consumer.init(null, undefined, {
      renderer: 'svg',
      locale: 'ES',
      ssr: true,
      width: 320,
      height: 180,
    });
    chart.setOption({
      xAxis: { type: 'category', data: ['One', 'Two'] },
      yAxis: { type: 'value' },
      series: [{ type: 'bar', data: [2, 4] }],
    });
    assert.equal(chart.getZr().painter.getType(), 'svg');
    assert.equal(chart.getOption().series[0].type, 'bar');
    assert.equal(chart.getModel().getLocaleModel().get('time.month')[0], 'enero');
    const svg = chart.renderToSVGString();
    assert.match(svg, /<svg\b/);
    assert.match(svg, /<path\b/);
    assert.match(svg, /One/);
  } finally {
    chart?.dispose();
    await rm(temporary, { recursive: true, force: true });
  }
});
