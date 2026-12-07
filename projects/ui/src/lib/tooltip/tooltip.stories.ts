import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { WxButton } from '../button/button';
import { WxTooltip } from './tooltip';

/** Help on mouse hover or keyboard focus. It is a description, not the name. */
const meta: Meta = {
  title: 'UI/Tooltip',
  decorators: [moduleMetadata({ imports: [WxButton, WxTooltip] })],
};
export default meta;

export const OnIconButtons: StoryObj = {
  render: () => ({
    template: `
      <div class="flex gap-2 p-12">
        <button wxButton appearance="ghost" iconStart="refresh-cw" aria-label="Refresh" wxTooltip="Refresh the list"></button>
        <button wxButton appearance="ghost" iconStart="download" aria-label="Download" wxTooltip="Download the results as CSV"></button>
        <button wxButton appearance="ghost" iconStart="trash-2" aria-label="Delete" wxTooltip="Delete permanently"></button>
      </div>`,
  }),
};
