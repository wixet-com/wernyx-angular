import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { I18n, TranslatePipe } from '../i18n';
import { WxButton } from '../button/button';
import { WxField } from '../forms/field';
import { WxInput } from '../forms/input';
import { WxNotification } from '../notification/notification';
import type { PromptOptions } from './dialog-options';
import { WxDialog, WxDialogActions } from './dialog';

/** Dialog that asks for a text (e.g. the name of something new). Opened with WxDialogs.prompt(). */
let nextId = 0;

@Component({
  selector: 'wx-prompt-dialog',
  imports: [TranslatePipe, WxButton, WxDialog, WxDialogActions, WxField, WxInput, WxNotification],
  template: `
    <wx-dialog [heading]="options.heading" [description]="options.description">
      <form [id]="formId" class="grid gap-4" (submit)="submit($event)" novalidate>
        <wx-field [label]="options.label ?? ('ui.dialogs.name' | t)" [error]="shownError()">
          <input
            wxInput
            data-wx-autofocus
            autocomplete="off"
            required
            [attr.maxlength]="maxLength"
            [placeholder]="options.placeholder ?? ''"
            [value]="value()"
            (input)="value.set(nameInput.value)"
            #nameInput
            (blur)="touched.set(true)"
          />
        </wx-field>
        @if (actionError()) {
          <wx-notification tone="danger">{{ actionError() }}</wx-notification>
        }
      </form>
      <div wxDialogActions>
        <button
          type="button"
          wxButton
          appearance="outline"
          [disabled]="pending()"
          (click)="ref.close(null)"
        >
          {{ 'ui.cancel' | t }}
        </button>
        <button type="submit" [attr.form]="formId" wxButton [loading]="pending()">
          {{ options.submitLabel ?? ('ui.dialogs.create' | t) }}
        </button>
      </div>
    </wx-dialog>
  `,
})
export class WxPromptDialog {
  /** Unique id: the footer button (outside the <form>) submits it with form="…". */
  protected readonly formId = `wx-prompt-form-${nextId++}`;
  protected readonly options = inject<PromptOptions>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<string | null>>(DialogRef);
  private readonly i18n = inject(I18n);

  protected readonly maxLength = this.options.maxLength ?? 255;
  protected readonly value = signal(this.options.initialValue ?? '');
  protected readonly touched = signal(false);
  protected readonly pending = signal(false);
  protected readonly actionError = signal('');

  private readonly validationError = computed(() => {
    const value = this.value().trim();
    if (!value) return this.i18n.t('ui.dialogs.required');
    if (value.length > this.maxLength)
      return this.i18n.t('ui.dialogs.tooLong', { max: this.maxLength });
    return this.options.validate?.(value) ?? null;
  });
  /** The error is only shown once the user has left the field or tried to submit. */
  protected readonly shownError = computed(() =>
    this.touched() ? (this.validationError() ?? undefined) : undefined,
  );

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    this.touched.set(true);
    if (this.validationError() || this.pending()) return;
    const value = this.value().trim();
    if (!this.options.action) return this.ref.close(value);
    this.pending.set(true);
    this.ref.disableClose = true;
    this.actionError.set('');
    try {
      await this.options.action(value);
      this.ref.close(value);
    } catch (error) {
      this.actionError.set(this.options.errorMessage?.(error) ?? this.i18n.t('ui.dialogs.error'));
    } finally {
      this.pending.set(false);
      this.ref.disableClose = false;
    }
  }
}
