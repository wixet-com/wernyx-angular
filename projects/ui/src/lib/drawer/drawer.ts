import { Component, Directive, inject, input } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { TranslatePipe } from '../i18n/pipes';
import { WxButton } from '../button/button';

/**
 * Frame of a panel opened with WxDrawers: fixed header, scrolling content and
 * fixed footer with the actions.
 *
 *   <wx-drawer [heading]="video.name" [description]="…">
 *     …content…
 *     <div wxDrawerActions>
 *       <button wxButton appearance="outline" (click)="close()">Cancel</button>
 *       <button wxButton (click)="save()">Save</button>
 *     </div>
 *   </wx-drawer>
 *
 * On open, focus goes to the title (the screen reader announces it and the user starts
 * reading from the top), not to the first button, which would be "Close".
 */
@Component({
  selector: 'wx-drawer',
  imports: [WxButton, TranslatePipe],
  host: {
    class:
      'flex h-full w-full flex-col border-l border-border bg-surface-solid shadow-popup ' +
      'pb-[env(safe-area-inset-bottom)]',
  },
  template: `
    <header class="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
      <div class="min-w-0">
        <h2 tabindex="-1" class="m-0 truncate text-lg font-bold outline-none">{{ heading() }}</h2>
        @if (description()) {
          <p class="m-0 mt-1 text-sm text-fg-muted">{{ description() }}</p>
        }
      </div>
      <button
        wxButton
        appearance="ghost"
        iconStart="x"
        [attr.aria-label]="'ui.close' | t"
        (click)="dialogRef.disableClose || dialogRef.close()"
      ></button>
    </header>

    <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5"><ng-content /></div>

    <ng-content select="[wxDrawerActions]" />
  `,
})
export class WxDrawer {
  readonly heading = input.required<string>();
  readonly description = input<string>();
  protected readonly dialogRef = inject(DialogRef);
}

@Directive({
  selector: '[wxDrawerActions]',
  host: {
    class:
      'flex justify-end gap-2 border-t border-border px-6 py-3 ' +
      // On phones, full-width buttons (easier to tap)
      'max-sm:[&>*]:flex-1 max-sm:[&>*]:justify-center',
  },
})
export class WxDrawerActions {}

export const WX_DRAWER = [WxDrawer, WxDrawerActions] as const;
