import { Component, Directive, inject, input } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { TranslatePipe } from '../i18n/pipes';
import { WxButton } from '../button/button';

/**
 * Frame of a panel opened with WxPopovers: title, close button, content and footer.
 * On a phone it shows as a bottom sheet (wx-sheet-panel class on the container).
 *
 *   <wx-popover [heading]="'Filter by status'">
 *     …content…
 *     <div wxPopoverActions><button wxButton (click)="apply()">Apply</button></div>
 *   </wx-popover>
 */
@Component({
  selector: 'wx-popover',
  imports: [WxButton, TranslatePipe],
  host: {
    class:
      'block max-h-[min(36rem,calc(100dvh-2rem))] overflow-y-auto overscroll-contain border border-border bg-surface-solid p-4 shadow-popup ' +
      'rounded-control [.wx-sheet-panel_&]:max-h-[85dvh] [.wx-sheet-panel_&]:rounded-b-none [.wx-sheet-panel_&]:rounded-t-card ' +
      '[.wx-sheet-panel_&]:pb-[max(1rem,env(safe-area-inset-bottom))]',
  },
  template: `
    <div class="mb-3 flex items-center justify-between gap-3">
      <h2 class="m-0 text-sm font-semibold text-heading">{{ heading() }}</h2>
      <button
        wxButton
        appearance="ghost"
        size="s"
        iconStart="x"
        [attr.aria-label]="'ui.close' | t"
        (click)="dialogRef.close()"
      ></button>
    </div>
    <ng-content />
    <ng-content select="[wxPopoverActions]" />
  `,
})
export class WxPopover {
  readonly heading = input.required<string>();
  protected readonly dialogRef = inject(DialogRef);
}

@Directive({
  selector: '[wxPopoverActions]',
  host: {
    class:
      'mt-4 flex justify-end gap-2 ' +
      // In the bottom sheet: full-width buttons, always visible while scrolling
      '[.wx-sheet-panel_&]:sticky [.wx-sheet-panel_&]:-bottom-4 [.wx-sheet-panel_&]:-mx-4 [.wx-sheet-panel_&]:border-t ' +
      '[.wx-sheet-panel_&]:border-border [.wx-sheet-panel_&]:bg-surface-solid [.wx-sheet-panel_&]:px-4 [.wx-sheet-panel_&]:py-3 ' +
      '[.wx-sheet-panel_&]:[&>*]:flex-1 [.wx-sheet-panel_&]:[&>*]:justify-center',
  },
})
export class WxPopoverActions {}

export const WX_POPOVER = [WxPopover, WxPopoverActions] as const;
