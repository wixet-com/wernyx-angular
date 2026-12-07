import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxNotification } from './notification';

const meta: Meta<WxNotification> = {
  title: 'UI/Notification',
  component: WxNotification,
  tags: ['autodocs'],
  argTypes: {
    tone: { control: 'inline-radio', options: ['info', 'success', 'warning', 'danger'] },
  },
  args: { tone: 'info', heading: '', closable: false },
  render: (args) => ({
    props: args,
    template: `
      <wx-notification [tone]="tone" [heading]="heading" [closable]="closable" class="max-w-md">
        Videos are processed in the background. We will notify you when they finish.
      </wx-notification>`,
  }),
};
export default meta;

type Story = StoryObj<WxNotification>;

export const Info: Story = {};
export const WithHeading: Story = {
  args: { tone: 'danger', heading: 'Unable to sign in' },
  render: (args) => ({
    props: args,
    template: `
      <wx-notification [tone]="tone" [heading]="heading" class="max-w-md">
        Email or password is incorrect.
      </wx-notification>`,
  }),
};
export const Closable: Story = { args: { tone: 'success', closable: true } };

export const AllTones: Story = {
  render: () => ({
    template: `
      <div class="grid max-w-md gap-3">
        <wx-notification tone="info">Informational</wx-notification>
        <wx-notification tone="success">Saved successfully</wx-notification>
        <wx-notification tone="warning" heading="Quota almost used up">You have used 90% this month.</wx-notification>
        <wx-notification tone="danger" heading="Upload failed">The file exceeds 2 GB.</wx-notification>
      </div>`,
  }),
};
