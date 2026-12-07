import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxAvatar } from './avatar';

const meta: Meta<WxAvatar> = {
  title: 'UI/Avatar',
  component: WxAvatar,
  tags: ['autodocs'],
  argTypes: { size: { control: 'inline-radio', options: ['xs', 's', 'm'] } },
  args: { name: 'Jane Smith', size: 'm', src: null },
};
export default meta;

type Story = StoryObj<WxAvatar>;

export const Initials: Story = {};

/** If the image fails to load, it falls back to the initials. */
export const BrokenImage: Story = { args: { src: '/does-not-exist.jpg' } };

export const Sizes: Story = {
  render: () => ({
    template: `
      <div class="flex items-center gap-3">
        <wx-avatar name="Jane Smith" size="xs" />
        <wx-avatar name="Jane Smith" size="s" />
        <wx-avatar name="Jane Smith" size="m" />
      </div>
    `,
  }),
};
