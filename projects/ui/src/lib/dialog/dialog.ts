import { Component, Directive, inject, input } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { TranslatePipe } from '../i18n/pipes';
import { WxButton } from '../button/button';

/*
 * DIALOGS with @angular/cdk/dialog.
 *
 * The CDK does the hard part of a modal:
 *  - renders it above everything (overlay) with a darkened backdrop
 *  - traps focus inside while it is open (focus trap)
 *  - Escape and clicking outside close it
 *  - on close, returns focus to the button that opened it
 *  - role="dialog" and aria-modal
 * We only provide the visual "frame": this component.
 *
 * Usage:
 *   // 1. A component with the content, using <wx-dialog> as its frame
 *   // 2. Open it from anywhere:
 *   private readonly dialog = inject(Dialog);
 *   this.dialog.open(NewAnalysisDialog, { ariaLabel: 'New analysis' });
 *
 * `ariaLabel` names the dialog for the screen reader.
 */
@Component({
  selector: 'wx-dialog',
  imports: [WxButton, TranslatePipe],
  host: {
    class:
      'block w-[min(32rem,calc(100vw-2rem))] rounded-card border border-border bg-surface-solid p-6 shadow-popup',
  },
  template: `
    <div class="flex items-start justify-between gap-4">
      <div>
        <h2 class="m-0 text-lg font-bold">{{ heading() }}</h2>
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
    </div>

    <div class="mt-6"><ng-content /></div>

    <!-- The footer buttons are projected here: <div wxDialogActions>…</div> -->
    <ng-content select="[wxDialogActions]" />
  `,
})
export class WxDialog {
  readonly heading = input.required<string>();
  readonly description = input<string>();

  // The CDK injects DialogRef into the component opened with dialog.open().
  // With disableClose (e.g. while saving) the ✕ does not close it either.
  protected readonly dialogRef = inject(DialogRef);
}

@Directive({
  selector: '[wxDialogActions]',
  host: { class: 'mt-6 flex justify-end gap-2' },
})
export class WxDialogActions {}
