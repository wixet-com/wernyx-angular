import { Component, computed, inject, input, model, output } from '@angular/core';
import { I18n } from '@wernyx/ui';
import { formatDateRange } from '@wernyx/ui';
import { TranslatePipe } from '@wernyx/ui';
import { WxCalendar } from '@wernyx/ui';
import { WxDatePresets } from '@wernyx/ui';
import { normalizeRange, type WxDateRange } from '@wernyx/ui';
import { WxField } from '@wernyx/ui';
import { WxInput } from '@wernyx/ui';
import {
  textFitsLength,
  type WxFilterOption,
  type WxFilterType,
  type WxNumberRange,
} from './data-table-filters';

let nextId = 0;

const CHOICE =
  'flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-fg hover:bg-surface-muted';
const CHOICE_INPUT = 'size-4 shrink-0 cursor-pointer accent-primary';

/**
 * The control of a filter according to its type. It edits a DRAFT (`value`): the caller
 * decides when to apply it (Apply button or Enter in the text fields → `submit`).
 */
@Component({
  selector: 'wx-filter-editor',
  imports: [WxCalendar, WxDatePresets, WxField, WxInput, TranslatePipe],
  host: { class: 'block' },
  template: `
    @switch (type()) {
      @case ('text') {
        <input
          wxInput
          type="search"
          enterkeyhint="search"
          [attr.aria-label]="label()"
          [placeholder]="'ui.table.contains' | t"
          [attr.maxlength]="maxLength() ?? null"
          [wxInputInvalid]="textInvalid()"
          [wxInputDescribedBy]="lengthHint() ? hintId : null"
          [value]="text()"
          (input)="value.set(inputValue($event))"
          (keydown.enter)="confirm($event)"
        />
        @if (lengthHint(); as min) {
          <p
            [id]="hintId"
            class="m-0 mt-2 text-xs"
            [class]="textInvalid() ? 'text-danger' : 'text-fg-muted'"
          >
            {{ 'ui.table.minLength' | t: { count: min } }}
          </p>
        }
      }
      @case ('number') {
        <div class="grid grid-cols-2 gap-3">
          <wx-field [label]="'ui.table.min' | t">
            <input
              wxInput
              type="number"
              inputmode="decimal"
              [value]="range()[0] ?? ''"
              (input)="setBound(0, $event)"
              (keydown.enter)="confirm($event)"
            />
          </wx-field>
          <wx-field [label]="'ui.table.max' | t">
            <input
              wxInput
              type="number"
              inputmode="decimal"
              [value]="range()[1] ?? ''"
              (input)="setBound(1, $event)"
              (keydown.enter)="confirm($event)"
            />
          </wx-field>
        </div>
      }
      @case ('select') {
        <fieldset class="m-0 border-0 p-0">
          <legend class="sr-only">{{ label() }}</legend>
          <div class="grid max-h-72 overflow-y-auto overscroll-contain">
            <label [class]="choice">
              <input
                type="radio"
                [name]="name"
                [class]="choiceInput"
                [checked]="value() == null"
                (change)="value.set(null)"
              />
              {{ 'ui.table.any' | t }}
            </label>
            @for (option of options(); track option.value) {
              <label [class]="choice">
                <input
                  type="radio"
                  [name]="name"
                  [class]="choiceInput"
                  [checked]="value() === option.value"
                  (change)="value.set(option.value)"
                />
                {{ option.label }}
              </label>
            }
          </div>
        </fieldset>
      }
      @case ('multiSelect') {
        <fieldset class="m-0 border-0 p-0">
          <legend class="sr-only">{{ label() }}</legend>
          <div class="grid max-h-72 overflow-y-auto overscroll-contain">
            @for (option of options(); track option.value) {
              <label [class]="choice">
                <input
                  type="checkbox"
                  [class]="choiceInput"
                  [checked]="chosen().includes(option.value)"
                  (change)="toggle(option.value)"
                />
                {{ option.label }}
              </label>
            }
          </div>
        </fieldset>
      }
      @case ('date') {
        <div class="flex flex-col gap-4 sm:flex-row sm:items-start">
          <wx-date-presets [range]="dateRange()" (rangeChange)="value.set($event)" />
          <wx-calendar selection="range" [range]="dateRange()" (rangeChange)="value.set($event)" />
        </div>
        <p class="m-0 mt-3 text-xs text-fg-muted" aria-live="polite">
          {{ dateSummary() || ('ui.date.rangeHint' | t) }}
        </p>
      }
      @case ('boolean') {
        <fieldset class="m-0 border-0 p-0">
          <legend class="sr-only">{{ label() }}</legend>
          <div class="grid">
            @for (choice of booleans; track choice.key) {
              <label [class]="choice">
                <input
                  type="radio"
                  [name]="name"
                  [class]="choiceInput"
                  [checked]="value() === choice.value"
                  (change)="value.set(choice.value)"
                />
                {{ choice.key | t }}
              </label>
            }
          </div>
        </fieldset>
      }
    }
  `,
})
export class WxFilterEditor {
  readonly type = input.required<WxFilterType>();
  /** Column name (for the screen reader). */
  readonly label = input.required<string>();
  readonly options = input<readonly WxFilterOption[]>([]);
  /** 'text': bounds of the term (see `WxColumnFilter`). */
  readonly minLength = input<number | undefined>(undefined);
  readonly maxLength = input<number | undefined>(undefined);
  /** Draft of the value; shaped by its type (see data-table-filters.ts). */
  readonly value = model<unknown>(undefined);
  /** Enter in a text or number field. */
  readonly confirmed = output<void>();

  private readonly i18n = inject(I18n);
  protected readonly name = `wx-filter-${nextId++}`;
  protected readonly hintId = `${this.name}-hint`;
  protected readonly choice = CHOICE;
  protected readonly choiceInput = CHOICE_INPUT;
  protected readonly booleans = [
    { key: 'ui.table.any', value: undefined },
    { key: 'ui.table.yes', value: true },
    { key: 'ui.table.no', value: false },
  ] as const;

  protected readonly text = computed(() =>
    typeof this.value() === 'string' ? (this.value() as string) : '',
  );
  /** Minimum worth telling the user about (one character goes without saying). */
  protected readonly lengthHint = computed(() => {
    const min = this.minLength();
    return min !== undefined && min > 1 ? min : null;
  });
  protected readonly textInvalid = computed(
    () =>
      this.type() === 'text' &&
      !textFitsLength(this.text(), { minLength: this.minLength(), maxLength: this.maxLength() }),
  );
  protected readonly range = computed<WxNumberRange>(() =>
    Array.isArray(this.value()) ? (this.value() as WxNumberRange) : [null, null],
  );
  protected readonly chosen = computed<readonly string[]>(() =>
    Array.isArray(this.value()) ? (this.value() as string[]) : [],
  );
  protected readonly dateRange = computed(() => normalizeRange(this.value() as WxDateRange));
  protected readonly dateSummary = computed(() => formatDateRange(this.i18n, this.dateRange()));

  /**
   * Enter applies. preventDefault: the panel closes and focus returns to the button that
   * opened it; without this, the same keystroke would "press" that button and reopen it.
   */
  protected confirm(event: Event): void {
    event.preventDefault();
    if (this.textInvalid()) return;
    this.confirmed.emit();
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected setBound(index: 0 | 1, event: Event): void {
    const raw = this.inputValue(event);
    const number = raw === '' ? null : Number(raw);
    const next: [number | null, number | null] = [...this.range()];
    next[index] = number === null || Number.isNaN(number) ? null : number;
    this.value.set(next);
  }

  protected toggle(option: string): void {
    const chosen = this.chosen();
    this.value.set(
      chosen.includes(option) ? chosen.filter((value) => value !== option) : [...chosen, option],
    );
  }
}
