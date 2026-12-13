import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/angular-vite';

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Stories import the library by its name (like an app); here, from the source code. */
const libraryAliases = [
  { find: /^@wernyx\/ui$/, replacement: source('../src/public-api.ts') },
  { find: /^@wernyx\/ui\/(chart|data-table)$/, replacement: source('../$1/public-api.ts') },
];

/**
 * Storybook configuration: a catalog to view and try each component
 * in isolation, with all its states, without mounting the whole app.
 */
const config: StorybookConfig = {
  // Stories live next to each component: src/lib/**/xxx.stories.ts, chart/ and data-table/
  stories: [
    '../src/**/*.mdx',
    '../src/**/*.stories.ts',
    '../chart/*.stories.ts',
    '../data-table/*.stories.ts',
  ],
  addons: [
    // Generates a documentation page per component (inputs, examples, code)
    '@storybook/addon-docs',
    // "Accessibility" tab: runs axe (the same as in the tests) on each story
    '@storybook/addon-a11y',
  ],
  // Angular with Vite. Uses the `ng build` options (styles.css with Tailwind, etc.)
  framework: '@storybook/angular-vite',
  // Storybook sends anonymous usage statistics by default; not here.
  core: { disableTelemetry: true },
  viteFinal: (config) => {
    const current = config.resolve?.alias ?? [];
    const aliases = Array.isArray(current)
      ? current
      : Object.entries(current).map(([find, replacement]) => ({ find, replacement }));
    return { ...config, resolve: { ...config.resolve, alias: [...libraryAliases, ...aliases] } };
  },
};

export default config;
