import { Component, inject } from '@angular/core';
import { I18n } from '../i18n';
import { WxNotification } from '../notification/notification';
import { WxToaster } from './toaster';

/**
 * Where the toasts appear (bottom right). It goes only once, in App.
 * Each toast is a wx-notification: danger is announced as alert and the rest
 * as status, without stealing focus.
 */
@Component({
  selector: 'wx-toaster',
  imports: [WxNotification],
  host: {
    role: 'region',
    '[attr.aria-label]': "i18n.t('ui.toasts.region')",
    class:
      'pointer-events-none fixed inset-x-4 bottom-4 z-[1100] flex flex-col items-end gap-2 sm:left-auto sm:w-96',
  },
  template: `
    @for (toast of toaster.toasts(); track toast.id) {
      <!-- Opaque base: the tone backgrounds are translucent in the dark theme -->
      <div
        class="pointer-events-auto w-full overflow-hidden rounded-control bg-surface-solid shadow-popup ring-1 ring-border"
      >
        <wx-notification
          [tone]="toast.tone"
          [heading]="toast.heading"
          closable
          (closed)="toaster.dismiss(toast.id)"
        >
          {{ toast.message }}
        </wx-notification>
      </div>
    }
  `,
})
export class WxToasterOutlet {
  protected readonly toaster = inject(WxToaster);
  protected readonly i18n = inject(I18n);
}
