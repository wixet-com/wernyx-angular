import { Dialog, type DialogConfig, type DialogRef } from '@angular/cdk/dialog';
import { Service, inject, type Type } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { I18n } from '../i18n';
import { WxConfirmDialog } from './confirm-dialog';
import type { ConfirmOptions, PromptOptions } from './dialog-options';
import { WxPromptDialog } from './prompt-dialog';

/**
 * Common dialogs, as promises.
 *
 *   // Delete (with the action inside: spinner, errors and retry included)
 *   const deleted = await dialogs.confirmDelete({
 *     name: collection.name,
 *     action: () => collections.delete(collection.id),
 *   });
 *
 *   // Create by name
 *   const name = await dialogs.promptName({
 *     heading: i18n.t('orders.create'),
 *     action: (name) => collections.create(name),
 *   });
 *
 *   // Your own dialog (forms with several fields: a component with <wx-dialog>,
 *   // see the "UI/Dialogs" story and CreateCollectionDialog)
 *   const created = await dialogs.open(CreateCollectionDialog, { ariaLabel: '…' });
 *
 * Everything returns promises: pages do not touch the CDK Observables.
 */
@Service()
export class WxDialogs {
  private readonly dialog = inject(Dialog);
  private readonly i18n = inject(I18n);

  /** Opens a custom dialog; the value it was closed with, or undefined if cancelled. */
  open<R, D = unknown, C = unknown>(
    component: Type<C>,
    config?: DialogConfig<D, DialogRef<R, C>>,
  ): Promise<R | undefined> {
    return firstValueFrom(this.dialog.open<R, D, C>(component, config).closed);
  }

  /** true if confirmed (and, if there was an `action`, it succeeded). */
  confirm(options: ConfirmOptions): Promise<boolean> {
    const ref = this.dialog.open<boolean, ConfirmOptions>(WxConfirmDialog, {
      data: options,
      ariaLabel: options.heading,
      role: options.tone === 'danger' ? 'alertdialog' : 'dialog',
      autoFocus: '[data-wx-autofocus]',
    });
    return firstValueFrom(ref.closed).then((result) => result === true);
  }

  /** Standard delete confirmation. `requireTyping`: the name must be typed. */
  confirmDelete(options: {
    readonly name: string;
    readonly message?: string;
    readonly requireTyping?: boolean;
    readonly action?: () => Promise<unknown>;
    readonly errorMessage?: (error: unknown) => string;
  }): Promise<boolean> {
    return this.confirm({
      heading: this.i18n.t('ui.dialogs.deleteTitle', { name: options.name }),
      message: options.message ?? this.i18n.t('ui.dialogs.deleteMessage'),
      confirmLabel: this.i18n.t('ui.dialogs.delete'),
      tone: 'danger',
      confirmText: options.requireTyping ? options.name : undefined,
      action: options.action,
      errorMessage: options.errorMessage,
    });
  }

  /** The entered text (trimmed), or null if cancelled. */
  prompt(options: PromptOptions): Promise<string | null> {
    const ref = this.dialog.open<string | null, PromptOptions>(WxPromptDialog, {
      data: options,
      ariaLabel: options.heading,
      autoFocus: '[data-wx-autofocus]',
    });
    return firstValueFrom(ref.closed).then((result) => result ?? null);
  }

  /** "Create something by its name": prompt with the label "Name" and the button "Create". */
  promptName(
    options: Omit<PromptOptions, 'label' | 'submitLabel'> & { submitLabel?: string },
  ): Promise<string | null> {
    return this.prompt({
      ...options,
      label: this.i18n.t('ui.dialogs.name'),
      submitLabel: options.submitLabel ?? this.i18n.t('ui.dialogs.create'),
    });
  }
}
