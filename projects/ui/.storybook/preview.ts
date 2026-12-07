import { applicationConfig, type Decorator, type Preview } from '@storybook/angular-vite';
import { LOCALE_STORAGE_KEY } from '../src/lib/i18n';
import { provideStoryIcons } from './icons';

/**
 * Theme selector in the Storybook top bar (paintbrush icon).
 * Does the same as WxTheme in the app: set data-theme on <html>.
 */
const withTheme: Decorator = (story, context) => {
  document.documentElement.dataset['theme'] = context.globals['theme'] ?? 'light';
  return story();
};

/**
 * Language selector (globe icon). It is saved as a preference and the story
 * reloads: I18n reads the language when created, as in the app.
 * With nothing chosen, the browser language wins.
 */
const withLocale: Decorator = (story, context) => {
  const locale = context.globals['locale'];
  try {
    if (locale) localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // no storage: browser language
  }
  return story();
};

const preview: Preview = {
  globalTypes: {
    locale: {
      description: 'Language',
      toolbar: {
        icon: 'globe',
        items: [
          { value: 'es', title: 'Español' },
          { value: 'en', title: 'English' },
        ],
        dynamicTitle: true,
      },
    },
    theme: {
      description: 'Theme',
      toolbar: {
        icon: 'paintbrush',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    withTheme,
    withLocale,
    // applicationConfig: global providers, like app.config.ts in the app (here, the icons by name)
    applicationConfig({
      providers: [provideStoryIcons()],
    }),
  ],

  parameters: {
    // The background comes from our own CSS (the theme canvas), not Storybook
    backgrounds: { disable: true },
    a11y: {
      // 'error' → the Accessibility tab marks any violation as a failure
      test: 'error',
    },
  },
};

export default preview;
