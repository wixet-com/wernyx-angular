import { Dialog, type DialogRef } from '@angular/cdk/dialog';
import { Overlay, type ConnectedPosition } from '@angular/cdk/overlay';
import { DOCUMENT, Service, inject, type Type } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { WX_MOBILE_QUERY } from '../media/media-query';

export interface WxPopoverOptions<D> {
  /** The button that opens it: the panel is placed next to it (and focus returns to it on close). */
  readonly origin: HTMLElement;
  /** Panel name for the screen reader. */
  readonly ariaLabel: string;
  readonly data?: D;
  /** Selector of the element that receives focus on open (by default, the first focusable one). */
  readonly autoFocus?: string;
}

const POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 6 },
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 6 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -6 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -6 },
];

/**
 * Floating panels with interactive content (a filter, a calendar…), as a promise.
 *
 *   const value = await popovers.open(MyPanel, { origin: button, ariaLabel: 'Filter' });
 *
 * It is a CDK dialog (trapped focus, Escape, focus return, role="dialog"):
 *  - on desktop, attached to the button with a transparent backdrop (click outside = close);
 *  - on a phone, as a full-width bottom sheet with a darkened backdrop.
 * The component uses <wx-popover> as its frame and closes with DialogRef.close(value).
 * For a tooltip (text, no interaction) use wxTooltip.
 */
@Service()
export class WxPopovers {
  private readonly dialog = inject(Dialog);
  private readonly overlay = inject(Overlay);
  private readonly window = inject(DOCUMENT).defaultView;

  open<R, D = unknown, C = unknown>(
    component: Type<C>,
    options: WxPopoverOptions<D>,
  ): Promise<R | undefined> {
    const sheet = this.window?.matchMedia?.(WX_MOBILE_QUERY).matches ?? false;
    const ref: DialogRef<R, C> = this.dialog.open<R, D, C>(component, {
      data: options.data,
      ariaLabel: options.ariaLabel,
      autoFocus: options.autoFocus ?? 'first-tabbable',
      restoreFocus: options.origin,
      hasBackdrop: true,
      backdropClass: sheet ? 'cdk-overlay-dark-backdrop' : 'cdk-overlay-transparent-backdrop',
      panelClass: sheet ? 'wx-sheet-panel' : 'wx-popover-panel',
      width: sheet ? '100%' : undefined,
      maxWidth: sheet ? '100%' : 'calc(100vw - 1rem)',
      positionStrategy: sheet
        ? this.overlay.position().global().bottom('0').centerHorizontally()
        : this.overlay
            .position()
            .flexibleConnectedTo(options.origin)
            .withPositions(POSITIONS)
            .withPush(true)
            .withViewportMargin(8),
      scrollStrategy: sheet
        ? this.overlay.scrollStrategies.block()
        : this.overlay.scrollStrategies.reposition(),
    });
    return firstValueFrom(ref.closed);
  }
}
