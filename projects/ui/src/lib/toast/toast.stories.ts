import { Component, inject } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxButton } from '../button/button';
import { WxToasterOutlet } from './toaster-outlet';
import { WxToaster } from './toaster';

@Component({
  selector: 'story-toasts',
  imports: [WxButton, WxToasterOutlet],
  template: `
    <div class="flex flex-wrap gap-2">
      <button
        wxButton
        appearance="outline"
        (click)="toaster.success('Collection “Interviews” created.')"
      >
        Success
      </button>
      <button
        wxButton
        appearance="outline"
        (click)="toaster.info('Processing continues in the background.')"
      >
        Info
      </button>
      <button
        wxButton
        appearance="outline"
        (click)="toaster.error('The file could not be uploaded.', { heading: 'Upload failed' })"
      >
        Error
      </button>
    </div>
    <wx-toaster />
  `,
})
class ToastsDemo {
  protected readonly toaster = inject(WxToaster);
}

/** Short notices that confirm an action. They close on their own (errors: 8 s) or with the ✕. */
const meta: Meta<ToastsDemo> = { title: 'UI/Toasts', component: ToastsDemo };
export default meta;
export const Default: StoryObj<ToastsDemo> = {};
