import { Service, signal } from '@angular/core';
import type { WxNotificationTone } from '../notification/notification';

export interface WxToast {
  readonly id: number;
  readonly tone: WxNotificationTone;
  readonly message: string;
  readonly heading?: string;
}

export interface ToastOptions {
  readonly heading?: string;
  /** Visible ms. 5 s by default; errors, 8 s (there must be time to read them). 0 = until closed. */
  readonly duration?: number;
}

/**
 * Short notices that confirm an action ("Collection created"). Rendered with
 * <wx-toaster /> (only once, in App).
 *
 *   inject(WxToaster).success(i18n.t('orders.created'));
 *
 * For errors the user has to resolve on the page, a wx-notification next to
 * what failed is better: a toast disappears.
 */
@Service()
export class WxToaster {
  private nextId = 0;
  private readonly toastsSignal = signal<readonly WxToast[]>([]);
  readonly toasts = this.toastsSignal.asReadonly();

  success(message: string, options?: ToastOptions): number {
    return this.show('success', message, options);
  }

  info(message: string, options?: ToastOptions): number {
    return this.show('info', message, options);
  }

  error(message: string, options?: ToastOptions): number {
    return this.show('danger', message, { duration: 8_000, ...options });
  }

  show(tone: WxNotificationTone, message: string, options: ToastOptions = {}): number {
    const id = ++this.nextId;
    // At most 4 at a time: the oldest ones go away.
    this.toastsSignal.update((toasts) => [
      ...toasts.slice(-3),
      { id, tone, message, heading: options.heading },
    ]);
    const duration = options.duration ?? 5_000;
    if (duration > 0) setTimeout(() => this.dismiss(id), duration);
    return id;
  }

  dismiss(id: number): void {
    this.toastsSignal.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }
}
