import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import type { ColumnFiltersState } from '@tanstack/angular-table';
import { TranslatePipe } from '@wernyx/ui';
import { WxButton } from '@wernyx/ui';
import { normalizeRange, type WxDateRange } from '@wernyx/ui';
import { WX_POPOVER } from '@wernyx/ui';
import { textFitsLength, type WxFilterOption, type WxFilterType } from './data-table-filters';
import { WxFilterEditor } from './filter-editor';

export interface WxFilterField {
  readonly id: string;
  readonly label: string;
  readonly type: WxFilterType;
  readonly options: readonly WxFilterOption[];
  readonly value: unknown;
  readonly minLength?: number;
  readonly maxLength?: number;
}

/** A text term outside its bounds is not applied (the editor explains why). */
function canApply(field: WxFilterField, value: unknown): boolean {
  return field.type !== 'text' || typeof value !== 'string' || textFitsLength(value, field);
}

/** A single-click range counts as that day. */
function finish(type: WxFilterType, value: unknown): unknown {
  if (type !== 'date') return value;
  const range = normalizeRange(value as WxDateRange);
  return range?.from && !range.to ? { from: range.from, to: range.from } : range;
}

/** Filter of ONE column (from its header or its chip). Returns `{ value }`; null = remove it. */
@Component({
  selector: 'wx-filter-popover',
  imports: [WX_POPOVER, WxButton, WxFilterEditor, TranslatePipe],
  template: `
    <wx-popover
      [heading]="'ui.table.filterBy' | t: { column: field.label }"
      [class]="field.type === 'date' ? '' : 'sm:w-80'"
    >
      <wx-filter-editor
        [type]="field.type"
        [label]="field.label"
        [options]="field.options"
        [minLength]="field.minLength"
        [maxLength]="field.maxLength"
        [(value)]="value"
        (confirmed)="apply()"
      />
      <div wxPopoverActions>
        <button wxButton type="button" appearance="ghost" (click)="ref.close({ value: null })">
          {{ 'ui.date.clear' | t }}
        </button>
        <button wxButton type="button" [disabled]="!valid()" (click)="apply()">
          {{ 'ui.date.apply' | t }}
        </button>
      </div>
    </wx-popover>
  `,
})
export class WxFilterPopover {
  protected readonly field = inject<WxFilterField>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<{ value: unknown }>>(DialogRef);
  protected readonly value = signal(this.field.value);
  protected readonly valid = computed(() => canApply(this.field, this.value()));

  protected apply(): void {
    if (!this.valid()) return;
    this.ref.close({ value: finish(this.field.type, this.value()) });
  }
}

/** All filters at once ("Filters" button; on a phone, the way to filter). */
@Component({
  selector: 'wx-filters-panel',
  imports: [WX_POPOVER, WxButton, WxFilterEditor, TranslatePipe],
  template: `
    <wx-popover [heading]="'ui.table.filtersTitle' | t" class="sm:w-[38rem]">
      <div class="grid gap-5">
        @for (field of fields; track field.id; let i = $index) {
          <section [attr.aria-labelledby]="'wx-filters-' + i">
            <h3 [id]="'wx-filters-' + i" class="m-0 mb-2 text-sm font-semibold text-heading">
              {{ field.label }}
            </h3>
            <wx-filter-editor
              [type]="field.type"
              [label]="field.label"
              [options]="field.options"
              [minLength]="field.minLength"
              [maxLength]="field.maxLength"
              [value]="values()[field.id]"
              (valueChange)="set(field.id, $event)"
              (confirmed)="apply()"
            />
          </section>
        }
      </div>
      <div wxPopoverActions>
        <button wxButton type="button" appearance="ghost" (click)="ref.close({ filters: [] })">
          {{ 'ui.table.clearFilters' | t }}
        </button>
        <button wxButton type="button" [disabled]="!valid()" (click)="apply()">
          {{ 'ui.date.apply' | t }}
        </button>
      </div>
    </wx-popover>
  `,
})
export class WxFiltersPanel {
  protected readonly fields = inject<readonly WxFilterField[]>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<{ filters: ColumnFiltersState }>>(DialogRef);
  protected readonly values = signal<Record<string, unknown>>(
    Object.fromEntries(this.fields.map((field) => [field.id, field.value])),
  );

  protected readonly valid = computed(() =>
    this.fields.every((field) => canApply(field, this.values()[field.id])),
  );

  protected set(id: string, value: unknown): void {
    this.values.update((values) => ({ ...values, [id]: value }));
  }

  protected apply(): void {
    if (!this.valid()) return;
    const values = this.values();
    this.ref.close({
      filters: this.fields.map((field) => ({
        id: field.id,
        value: finish(field.type, values[field.id]),
      })),
    });
  }
}

export interface WxColumnChoice {
  readonly id: string;
  readonly label: string;
  readonly visible: boolean;
  readonly toggle: (visible: boolean) => void;
}

/** Visible columns: each checkbox applies immediately. */
@Component({
  selector: 'wx-columns-panel',
  imports: [WX_POPOVER],
  template: `
    <wx-popover [heading]="heading" class="sm:w-64">
      <div class="grid">
        @for (column of columns; track column.id) {
          <label
            class="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-fg hover:bg-surface-muted"
          >
            <input
              type="checkbox"
              class="size-4 shrink-0 cursor-pointer accent-primary"
              [checked]="column.visible"
              [disabled]="column.visible && visibleCount() === 1"
              (change)="toggle(column, $event)"
            />
            {{ column.label }}
          </label>
        }
      </div>
    </wx-popover>
  `,
})
export class WxColumnsPanel {
  private readonly data = inject<{ heading: string; columns: readonly WxColumnChoice[] }>(
    DIALOG_DATA,
  );
  protected readonly heading = this.data.heading;
  protected readonly columns = this.data.columns;
  protected readonly visibleCount = signal(this.columns.filter((column) => column.visible).length);

  protected toggle(column: WxColumnChoice, event: Event): void {
    const visible = (event.target as HTMLInputElement).checked;
    column.toggle(visible);
    this.visibleCount.update((count) => count + (visible ? 1 : -1));
  }
}
