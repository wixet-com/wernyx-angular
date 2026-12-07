import { Component, model, output } from '@angular/core';
import type { MessageKey } from '../i18n/translate';
import { TranslatePipe } from '../i18n/pipes';
import { WxButton } from '../button/button';
import { WX_DATE_PRESETS, presetRange, type WxDatePreset, type WxDateRange } from './date-utils';

const LABELS: Record<WxDatePreset, MessageKey> = {
  today: 'ui.date.presets.today',
  last7Days: 'ui.date.presets.last7Days',
  last30Days: 'ui.date.presets.last30Days',
  thisMonth: 'ui.date.presets.thisMonth',
  lastMonth: 'ui.date.presets.lastMonth',
};

/** Range shortcuts ("Last 7 days"…). On a phone, in a row; on desktop, in a column. */
@Component({
  selector: 'wx-date-presets',
  imports: [WxButton, TranslatePipe],
  template: `
    <div
      role="group"
      [attr.aria-label]="'ui.date.presetsLabel' | t"
      class="flex flex-wrap gap-1.5 sm:w-36 sm:flex-col"
    >
      @for (preset of presets; track preset) {
        <button
          wxButton
          type="button"
          size="s"
          class="sm:justify-start"
          [appearance]="isActive(preset) ? 'secondary' : 'ghost'"
          [attr.aria-pressed]="isActive(preset)"
          (click)="choose(preset)"
        >
          {{ labels[preset] | t }}
        </button>
      }
    </div>
  `,
})
export class WxDatePresets {
  readonly range = model<WxDateRange | null>(null);
  readonly picked = output<void>();

  protected readonly presets = WX_DATE_PRESETS;
  protected readonly labels = LABELS;

  protected isActive(preset: WxDatePreset): boolean {
    const range = this.range();
    const target = presetRange(preset);
    return range?.from === target.from && range?.to === target.to;
  }

  protected choose(preset: WxDatePreset): void {
    this.range.set(presetRange(preset));
    this.picked.emit();
  }
}
