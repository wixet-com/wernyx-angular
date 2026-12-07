import { Dialog, type DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { Service, inject, type Type } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface WxDrawerOptions<D> {
  /** Panel name for the screen reader (usually its title). */
  readonly ariaLabel: string;
  readonly data?: D;
  /** 'm' (28rem) for details and short forms; 'l' (40rem) for wide content. */
  readonly size?: 'm' | 'l';
  /** Does not close with Escape or clicking outside (e.g. while saving). */
  readonly disableClose?: boolean;
}

/**
 * Side panel (drawer), as a promise: view or edit an item without leaving the list.
 *
 *   const saved = await drawers.open(VideoDetailsDrawer, { ariaLabel: video.name, data: video });
 *
 * It is a CDK dialog (trapped focus, Escape, focus return, role="dialog"),
 * attached to the right and full height. On a phone it takes the whole screen.
 * The component uses <wx-drawer> as its frame and closes with DialogRef.close(value).
 *
 * Drawer or dialog? Drawer if the user needs to keep seeing the page
 * (a row's details, advanced filters, a long form); dialog for
 * a decision or a short form.
 */
@Service()
export class WxDrawers {
  private readonly dialog = inject(Dialog);
  private readonly overlay = inject(Overlay);

  open<R, D = unknown, C = unknown>(
    component: Type<C>,
    options: WxDrawerOptions<D>,
  ): Promise<R | undefined> {
    const ref: DialogRef<R, C> = this.dialog.open<R, D, C>(component, {
      data: options.data,
      ariaLabel: options.ariaLabel,
      disableClose: options.disableClose,
      autoFocus: 'first-heading',
      panelClass: ['wx-drawer-panel', options.size === 'l' ? 'wx-drawer-l' : 'wx-drawer-m'],
      backdropClass: 'cdk-overlay-dark-backdrop',
      height: '100%',
      positionStrategy: this.overlay.position().global().top('0').right('0'),
      scrollStrategy: this.overlay.scrollStrategies.block(),
    });
    return firstValueFrom(ref.closed);
  }
}
