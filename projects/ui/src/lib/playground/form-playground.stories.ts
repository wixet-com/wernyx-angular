import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { FormPlayground } from './form-playground';

/**
 * All form controls together, with fake data. It is the page the component
 * tests run against (e2e/components, Playwright project
 * "components").
 */
const meta: Meta<FormPlayground> = {
  title: 'Testing/Form playground',
  component: FormPlayground,
  parameters: { layout: 'padded' },
  // Manual a11y: the addon does not run axe on render (it would clash with the tests' axe);
  // the Accessibility panel still works on demand.
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<FormPlayground> = {};
