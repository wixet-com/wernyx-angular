import {
  Component,
  Directive,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { I18n } from '../i18n/i18n';
import { WxField } from '../forms/field';
import { WxPopovers } from '../popover/popovers';
import { fieldBoxStyles } from '../select/select-styles';
import { formatDateRange, formatIsoDate } from './date-format';
import {
  DATE_PANEL_FOCUS,
  WxDatePanel,
  type WxDatePanelData,
  type WxDatePanelResult,
} from './date-panel';
import type { WxDateRange, WxIsoDate } from './date-utils';
import { WxIcon } from '../icon/icon';

let nextId = 0;

/*
 * Date fields: a button that looks like an input and opens the calendar
 * (popover on desktop, bottom sheet on a phone). Value as ISO text.
 *
 *   <wx-field label="Due date">
 *     <wx-date-picker [formField]="f.dueDate" />
 *   </wx-field>
 *   <wx-field label="Period">
 *     <wx-date-range-picker [(value)]="period" />
 *   </wx-field>
 *
 * Accessible name = wx-field label + value ("Period, Oct 1 – 5, 2026").
 */
const TEMPLATE = `
  <button
    #trigger
    type="button"
    aria-haspopup="dialog"
    [id]="triggerId"
    [class]="boxClasses()"
    [disabled]="disabled()"
    [attr.aria-labelledby]="field ? field.labelId + ' ' + valueId : null"
    [attr.aria-label]="field ? null : (ariaLabel() ?? '') + ' ' + text()"
    [attr.aria-describedby]="field?.describedBy() ?? null"
    [attr.aria-invalid]="isInvalid() || null"
    (click)="open(trigger)"
    (blur)="touch.emit()"
  >
    <svg wxIcon="calendar" class="size-4 shrink-0 text-fg-muted" aria-hidden="true"></svg>
    <span [id]="valueId" class="min-w-0 flex-1 truncate text-left" [class.text-fg-muted]="!display()">
      {{ text() }}
    </span>
  </button>
`;

@Directive()
abstract class DatePickerBase {
  protected readonly i18n = inject(I18n);
  protected readonly field = inject(WxField, { optional: true });
  private readonly popovers = inject(WxPopovers);

  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly minDate = input<WxIsoDate | null>(null);
  readonly maxDate = input<WxIsoDate | null>(null);
  readonly placeholder = input<string>();
  /** Accessible name if it is not inside a wx-field. */
  readonly ariaLabel = input<string>();
  readonly size = input<'s' | 'm'>('m');
  readonly touch = output<void>();

  protected readonly triggerId = this.field?.controlId ?? `wx-date-${nextId++}`;
  protected readonly valueId = `${this.triggerId}-value`;

  protected abstract readonly display: () => string;
  protected abstract readonly defaultPlaceholder: () => string;
  protected abstract panelData(heading: string): WxDatePanelData;
  protected abstract apply(result: WxDatePanelResult): void;

  protected readonly text = computed(
    () => this.display() || this.placeholder() || this.defaultPlaceholder(),
  );
  protected readonly isInvalid = computed(
    () => (this.invalid() && this.touched()) || (this.field?.isInvalid() ?? false),
  );
  protected readonly boxClasses = computed(
    () =>
      fieldBoxStyles({ size: this.size(), invalid: this.isInvalid(), disabled: this.disabled() }) +
      ' cursor-pointer outline-none',
  );

  protected async open(trigger: HTMLElement): Promise<void> {
    const heading = this.field?.label() ?? this.ariaLabel() ?? this.defaultPlaceholder();
    const result = await this.popovers.open<WxDatePanelResult>(WxDatePanel, {
      origin: trigger,
      ariaLabel: heading,
      data: this.panelData(heading),
      autoFocus: DATE_PANEL_FOCUS,
    });
    if (result) this.apply(result);
    this.touch.emit();
  }
}

/** One day. */
@Component({
  selector: 'wx-date-picker',
  imports: [WxIcon],
  host: { class: 'block' },
  template: TEMPLATE,
})
export class WxDatePicker extends DatePickerBase implements FormValueControl<WxIsoDate | null> {
  readonly value = model<WxIsoDate | null>(null);

  protected readonly display = computed(() => formatIsoDate(this.i18n, this.value()));
  protected readonly defaultPlaceholder = () => this.i18n.t('ui.date.placeholder');

  protected panelData(heading: string): WxDatePanelData {
    return {
      heading,
      selection: 'single',
      value: this.value(),
      min: this.minDate(),
      max: this.maxDate(),
    };
  }

  protected apply(result: WxDatePanelResult): void {
    this.value.set(result.value ?? null);
  }
}

/** A range of days (both inclusive). */
@Component({
  selector: 'wx-date-range-picker',
  imports: [],
  host: { class: 'block' },
  template: TEMPLATE,
})
export class WxDateRangePicker
  extends DatePickerBase
  implements FormValueControl<WxDateRange | null>
{
  readonly value = model<WxDateRange | null>(null);

  protected readonly display = computed(() => formatDateRange(this.i18n, this.value()));
  protected readonly defaultPlaceholder = () => this.i18n.t('ui.date.rangePlaceholder');

  protected panelData(heading: string): WxDatePanelData {
    return {
      heading,
      selection: 'range',
      range: this.value(),
      min: this.minDate(),
      max: this.maxDate(),
    };
  }

  protected apply(result: WxDatePanelResult): void {
    this.value.set(result.range ?? null);
  }
}
