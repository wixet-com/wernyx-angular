import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxStatus } from './status';

const meta: Meta<WxStatus> = {
  title: 'UI/Status',
  component: WxStatus,
  tags: ['autodocs'],
  argTypes: {
    status: { control: 'inline-radio', options: ['online', 'processing', 'warning', 'error'] },
  },
  args: { status: 'online' },
  render: (args) => ({
    props: args,
    template: `<wx-status [status]="status">All systems operational</wx-status>`,
  }),
};
export default meta;

type Story = StoryObj<WxStatus>;

export const Online: Story = {};
export const Processing: Story = { args: { status: 'processing' } };
export const Warning: Story = { args: { status: 'warning' } };
// Not called "Error" so as not to shadow JavaScript's global Error
export const Failed: Story = { args: { status: 'error' } };
