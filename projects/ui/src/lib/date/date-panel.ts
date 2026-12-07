import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { I18n } from '../i18n/i18n';
import { TranslatePipe } from '../i18n/pipes';
import { WxButton } from '../button/button';
import { WX_POPOVER } from '../popover/popover';
import { WxCalendar } from './calendar';
import { formatDateRange } from './date-format';
import { WxDatePresets } from './date-presets';
import type { WxDateRange, WxIsoDate } from './date-utils';

export interface WxDatePanelData {
  readonly heading: string;
  readonly selection: 'single' | 'range';
  readonly value?: WxIsoDate | null;
  readonly range?: WxDateRange | null;
  readonly min?: WxIsoDate | null;
  readonly max?: WxIsoDate | null;
}

/** What the panel returns: the new value (null = cleared). No result = cancelled. */
export interface WxDatePanelResult {
  readonly value?: WxIsoDate | null;
  readonly range?: WxDateRange | null;
}

/** The selector selects the calendar's active day when the panel opens. */
export const DATE_PANEL_FOCUS = '[data-date][tabindex="0"]';

/**
 * Panel of wx-date-picker and wx-date-range-picker (opened with WxPopovers).
 * One day: it closes when picked. A range: shortcuts + two clicks + Apply.
 */
@Component({
  selector: 'wx-date-panel',
  imports: [WX_POPOVER, WxButton, WxCalendar, WxDatePresets, TranslatePipe],
  template: `
    <wx-popover [heading]="data.heading">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-start">
        @if (isRange) {
          <wx-date-presets [(range)]="range" />
        }
        <wx-calendar
          [selection]="data.selection"
          [(value)]="value"
          [(range)]="range"
          [min]="data.min ?? null"
          [max]="data.max ?? null"
          (picked)="closeIfSingle()"
        />
      </div>
      @if (isRange) {
        <p class="m-0 mt-3 text-xs text-fg-muted" aria-live="polite">
          {{ summary() || ('ui.date.rangeHint' | t) }}
        </p>
      }
      <div wxPopoverActions>
        <button wxButton type="button" appearance="ghost" (click)="clear()">
          {{ 'ui.date.clear' | t }}
        </button>
        @if (isRange) {
          <button wxButton type="button" [disabled]="!range()?.from" (click)="apply()">
            {{ 'ui.date.apply' | t }}
          </button>
        }
      </div>
    </wx-popover>
  `,
})
export class WxDatePanel {
  protected readonly data = inject<WxDatePanelData>(DIALOG_DATA);
  private readonly ref = inject<DialogRef<WxDatePanelResult>>(DialogRef);
  private readonly i18n = inject(I18n);

  protected readonly isRange = this.data.selection === 'range';
  protected readonly value = signal(this.data.value ?? null);
  protected readonly range = signal(this.data.range ?? null);
  protected readonly summary = computed(() => formatDateRange(this.i18n, this.range()));

  protected closeIfSingle(): void {
    if (!this.isRange) this.ref.close({ value: this.value() });
  }

  protected apply(): void {
    const range = this.range();
    // A single click = that day.
    this.ref.close({
      range: range?.from && !range.to ? { from: range.from, to: range.from } : range,
    });
  }

  protected clear(): void {
    this.ref.close(this.isRange ? { range: null } : { value: null });
  }
}
