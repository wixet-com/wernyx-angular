import { provideRouter } from '@angular/router';
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import { WxBreadcrumbs } from './breadcrumbs/breadcrumbs';
import { WxCopyButton } from './copy-button/copy-button';
import { WxRefresh } from './refresh/refresh';
import { WxResourceActions, WxResourceHeader } from './resource-header/resource-header';
import { WxStatus } from './status/status';

/**
 * Console details: breadcrumbs, resource header with a counter,
 * refresh with the update time, status indicators and copying IDs.
 * Fictitious data.
 */
const meta: Meta = {
  title: 'UI/Console details',
  decorators: [
    applicationConfig({ providers: [provideRouter([])] }),
    moduleMetadata({
      imports: [
        WxBreadcrumbs,
        WxCopyButton,
        WxRefresh,
        WxResourceActions,
        WxResourceHeader,
        WxStatus,
      ],
    }),
  ],
};
export default meta;

export const Overview: StoryObj = {
  render: () => ({
    props: {
      updatedAt: Date.now(),
      crumbs: [
        { label: 'Emotion analysis', link: '/' },
        { label: 'Interviews', link: '/' },
        { label: 'demo-call.webm' },
      ],
    },
    template: `
      <div class="grid max-w-3xl gap-8">
        <wx-breadcrumbs [items]="crumbs" />
        <wx-resource-header heading="Videos" count="25+" description="Statuses provided by the service.">
          <wx-refresh wxResourceActions [updatedAt]="updatedAt" />
        </wx-resource-header>
        <div class="flex flex-wrap gap-6">
          <wx-status status="online">Completed</wx-status>
          <wx-status status="processing">Processing</wx-status>
          <wx-status status="warning">Uploaded</wx-status>
          <wx-status status="error">Error</wx-status>
        </div>
        <p class="m-0 inline-flex items-center gap-1 font-mono text-xs text-fg-muted">
          ID 019a0000-0000-7000-8000-000000000104
          <button wxCopy="019a0000-0000-7000-8000-000000000104" label="Copy video ID"></button>
        </p>
      </div>`,
  }),
};
