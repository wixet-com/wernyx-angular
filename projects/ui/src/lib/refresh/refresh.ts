import { Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { I18n } from '../i18n';
import { WxButton } from '../button/button';
import { WxTooltip } from '../tooltip/tooltip';

/**
 * Refresh data showing when it was fetched (as in cloud consoles):
 * "Updated 14:32:10" + icon button. The time is that of the last real
 * response (e.g. query.dataUpdatedAt()), never the clock's.
 *
 *   <wx-refresh [updatedAt]="list.updatedAt()" [loading]="list.refreshing()" (refresh)="list.refresh()" />
 */
@Component({
  selector: 'wx-refresh',
  imports: [WxButton, WxTooltip],
  host: { class: 'inline-flex items-center gap-2' },
  template: `
    @if (updatedText()) {
      <span class="hidden text-xs text-fg-muted tabular-nums sm:inline">{{ updatedText() }}</span>
    }
    <button
      wxButton
      appearance="outline"
      iconStart="refresh-cw"
      [loading]="loading()"
      [attr.aria-label]="name()"
      [wxTooltip]="name()"
      (click)="refresh.emit()"
    ></button>
  `,
})
export class WxRefresh {
  /** Epoch ms of the data shown; 0/null = none yet. */
  readonly updatedAt = input<number | null>(null);
  readonly loading = input(false, { transform: booleanAttribute });
  /** Accessible name of the button; "Refresh" by default. */
  readonly label = input<string>();
  readonly refresh = output<void>();

  private readonly i18n = inject(I18n);
  protected readonly name = computed(() => this.label() || this.i18n.t('ui.refresh.refresh'));
  protected readonly updatedText = computed(() => {
    const at = this.updatedAt();
    return at ? this.i18n.t('ui.refresh.updated', { time: this.i18n.formatDate(at, 'time') }) : '';
  });
}
