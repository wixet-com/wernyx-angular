import { provideRouter } from '@angular/router';
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import { WxButton } from '../button/button';
import { WxPageHeader, WxPageHeaderActions } from './page-header';

const meta: Meta<WxPageHeader> = {
  title: 'UI/Page header',
  component: WxPageHeader,
  tags: ['autodocs'],
  decorators: [
    applicationConfig({ providers: [provideRouter([])] }),
    moduleMetadata({ imports: [WxButton, WxPageHeaderActions] }),
  ],
};
export default meta;

type Story = StoryObj<WxPageHeader>;

export const WithActions: Story = {
  render: () => ({
    template: `
      <wx-page-header heading="Collections" description="Organize videos and check the real status of their processing.">
        <button wxButton wxPageHeaderActions appearance="outline" iconStart="refresh-cw">Refresh</button>
        <button wxButton wxPageHeaderActions iconStart="plus">Create collection</button>
      </wx-page-header>`,
  }),
};

export const WithBackLink: Story = {
  render: () => ({
    template: `<wx-page-header heading="Interviews" description="Candidate interviews" back="/" backLabel="Collections" />`,
  }),
};
