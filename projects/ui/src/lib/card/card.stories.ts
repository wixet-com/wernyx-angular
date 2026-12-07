import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { WxBadge } from '../badge/badge';
import { WxCard } from './card';

const meta: Meta<WxCard> = {
  title: 'UI/Card',
  component: WxCard,
  decorators: [moduleMetadata({ imports: [WxBadge] })],
  tags: ['autodocs'],
  args: { interactive: false },
  render: (args) => ({
    props: args,
    template: `
      <wx-card [interactive]="interactive" class="max-w-sm">
        <div class="flex items-center justify-between">
          <h2 class="m-0 text-lg font-semibold">emotion-api</h2>
          <wx-badge tone="success">healthy</wx-badge>
        </div>
        <p class="m-0 mt-2 text-sm text-fg-muted">Facial emotion analysis over video.</p>
      </wx-card>
    `,
  }),
};
export default meta;

type Story = StoryObj<WxCard>;

export const Default: Story = {};

/** Hover over it: it rises with the bluish shadow of wixet.com. */
export const Interactive: Story = { args: { interactive: true } };
