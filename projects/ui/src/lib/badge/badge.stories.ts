import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxBadge } from './badge';

const meta: Meta<WxBadge> = {
  title: 'UI/Badge',
  component: WxBadge,
  tags: ['autodocs'],
  argTypes: {
    tone: {
      control: 'inline-radio',
      options: ['neutral', 'brand', 'info', 'success', 'warning', 'danger'],
    },
  },
  args: { tone: 'brand' },
  // With `component` + its own tag (<wx-badge>) Storybook already knows how to import it.
  render: (args) => ({ props: args, template: `<wx-badge [tone]="tone">Production</wx-badge>` }),
};
export default meta;

type Story = StoryObj<WxBadge>;

export const Default: Story = {};

export const AllTones: Story = {
  render: () => ({
    template: `
      <div class="flex flex-wrap gap-2">
        <wx-badge>neutral</wx-badge>
        <wx-badge tone="brand">brand</wx-badge>
        <wx-badge tone="info">info</wx-badge>
        <wx-badge tone="success">success</wx-badge>
        <wx-badge tone="warning">warning</wx-badge>
        <wx-badge tone="danger">danger</wx-badge>
      </div>
    `,
  }),
};
