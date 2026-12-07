import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { WxDescriptionList } from './description-list';

/** Label/value pairs of a detail sheet. Fictitious data. */
const meta: Meta = {
  title: 'UI/Description list',
  decorators: [moduleMetadata({ imports: [WxDescriptionList] })],
};
export default meta;

export const Default: StoryObj = {
  render: () => ({
    template: `
      <dl wxDescriptionList class="max-w-2xl">
        <div><dt>Uploaded</dt><dd>3 Oct 2026, 14:02</dd></div>
        <div><dt>Size</dt><dd class="tabular-nums">48,213,004 bytes</dd></div>
        <div><dt>Video duration</dt><dd class="tabular-nums">3.5 s</dd></div>
        <div><dt>Processing time</dt><dd>Not available</dd></div>
        <div><dt>External execution</dt><dd class="wx-mono">arn:aws:states:eu-west-1:000000000000:execution:demo</dd></div>
      </dl>`,
  }),
};
