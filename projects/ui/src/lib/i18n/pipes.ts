import { Pipe, inject, type PipeTransform } from '@angular/core';
import { I18n, type DateStyle } from './i18n';
import type { MessageKey, MessageParams } from './translate';

/*
 * Deliberately impure pipes: they read the locale signal, so Angular
 * re-evaluates them (and repaints, also with OnPush) when the language changes.
 */

/** {{ 'ui.dialogs.confirm' | t }} · {{ 'ui.progressOf' | t: { name } }} */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(key: MessageKey, params?: MessageParams): string {
    return this.i18n.t(key, params);
  }
}

/** {{ row.createdAt | wxDate }} · {{ row.createdAt | wxDate: 'date' }} */
@Pipe({ name: 'wxDate', pure: false })
export class LocalizedDatePipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(
    value: string | number | Date | null | undefined,
    style: DateStyle = 'datetime',
  ): string {
    return this.i18n.formatDate(value, style);
  }
}

export const I18N_PIPES = [TranslatePipe, LocalizedDatePipe] as const;
