import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { I18n, TranslatePipe } from '../i18n';
import { WxButton } from '../button/button';
import { WxField } from '../forms/field';
import { WxInput } from '../forms/input';
import { WxNotification } from '../notification/notification';
import type { ConfirmOptions } from './dialog-options';
import { WxDialog, WxDialogActions } from './dialog';

/** Confirmation dialog. Opened with WxDialogs.confirm() / confirmDelete(). */
let nextId = 0;

@Component({
  selector: 'wx-confirm-dialog',
  imports: [TranslatePipe, WxButton, WxDialog, WxDialogActions, WxField, WxInput, WxNotification],
  template: `
    <wx-dialog [heading]="options.heading" [description]="options.message">
      <form [id]="formId" class="grid gap-4" (submit)="confirm($event)">
        @if (options.confirmText) {
          <wx-field [label]="'ui.dialogs.typeToConfirm' | t: { name: options.confirmText }">
            <input
              wxInput
              data-wx-autofocus
              autocomplete="off"
              [value]="typed()"
              (input)="typed.set(confirmInput.value)"
              #confirmInput
            />
          </wx-field>
        }
        @if (error()) {
          <wx-notification tone="danger">{{ error() }}</wx-notification>
        }
      </form>
      <div wxDialogActions>
        <!-- For destructive actions focus starts on Cancel: Enter does not delete by accident -->
        <button
          type="button"
          wxButton
          appearance="outline"
          [attr.data-wx-autofocus]="options.confirmText ? null : ''"
          [disabled]="pending()"
          (click)="ref.close(false)"
        >
          {{ 'ui.cancel' | t }}
        </button>
        <button
          type="submit"
          [attr.form]="formId"
          wxButton
          [appearance]="options.tone === 'danger' ? 'danger' : 'primary'"
          [loading]="pending()"
          [disabled]="!canConfirm()"
        >
          {{ options.confirmLabel ?? ('ui.dialogs.confirm' | t) }}
        </button>
      </div>
    </wx-dialog>
  `,
})
export class WxConfirmDialog {
  /** Unique id: the footer button (outside the <form>) submits it with form="…". */
  protected readonly formId = `wx-confirm-form-${nextId++}`;
  protected readonly options = inject<ConfirmOptions>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly i18n = inject(I18n);

  protected readonly typed = signal('');
  protected readonly pending = signal(false);
  protected readonly error = signal('');

  protected readonly canConfirm = computed(
    () => !this.options.confirmText || this.typed().trim() === this.options.confirmText,
  );

  protected async confirm(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.canConfirm() || this.pending()) return;
    if (!this.options.action) return this.ref.close(true);
    this.pending.set(true);
    this.ref.disableClose = true; // neither Escape nor clicking outside while it runs
    this.error.set('');
    try {
      await this.options.action();
      this.ref.close(true);
    } catch (error) {
      this.error.set(this.options.errorMessage?.(error) ?? this.i18n.t('ui.dialogs.error'));
    } finally {
      this.pending.set(false);
      this.ref.disableClose = false;
    }
  }
}
