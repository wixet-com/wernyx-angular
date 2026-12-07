import { Component, booleanAttribute, computed, inject, input, model, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { variants } from '../variants/variants';
import { WxIcon, type WxIconInput } from '../icon/icon';
import { WxField } from './field';

let nextId = 0;

export interface WxRadioOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
  /** Supporting text below the label (not shown in `segmented`). */
  readonly description?: string;
  readonly icon?: WxIconInput;
  readonly disabled?: boolean;
}

/*
 * One option among several, with NATIVE RADIOS (hidden in `segmented` and `card`):
 * the arrows change the option, Tab enters and leaves the group and the screen reader announces
 * "2 of 3, selected" without writing any custom keyboard or ARIA code.
 * The look comes from `has-[:checked]` on the label: there is no duplicated state.
 */
const groupStyles = variants({
  variants: {
    appearance: {
      list: 'grid gap-3',
      segmented: 'flex w-full gap-1 rounded-control bg-surface-muted p-1 sm:inline-flex sm:w-auto',
      card: 'grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]',
    },
  },
});

const optionStyles = variants({
  base: 'flex cursor-pointer transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
  variants: {
    appearance: {
      list: 'items-start gap-2.5 text-sm text-fg',
      segmented:
        'min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg font-semibold text-fg-muted ' +
        'hover:text-fg has-[:checked]:bg-surface-solid has-[:checked]:text-heading has-[:checked]:shadow-card ' +
        'has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-focus/30 sm:flex-none',
      card:
        'items-start gap-3 rounded-control border border-border bg-surface-solid p-4 text-sm text-fg hover:border-border-strong ' +
        'has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-primary/15',
    },
    size: { s: '', m: '' },
  },
  defaultVariants: { size: 'm' },
  // Padding and text size of a segment depend on the size; the other appearances do not change.
  compoundVariants: [
    { appearance: 'segmented', size: 'm', class: 'px-3 py-1.5 text-sm' },
    { appearance: 'segmented', size: 's', class: 'px-2.5 py-1 text-xs' },
  ],
});

/**
 * Choose ONE option among a few (2–6) that are best seen all at once.
 *
 *   <wx-field label="Visibility">
 *     <wx-radio-group [formField]="f.visibility" [options]="visibilities" />
 *   </wx-field>
 *
 *   <!-- View / period switcher (toolbars, dashboards): -->
 *   <wx-radio-group appearance="segmented" ariaLabel="Period" [options]="periods" [(value)]="period" />
 *
 * - `list`: radios in a column, with an optional description (forms).
 * - `segmented`: joined buttons (2–4 short options). Full width on phones.
 * - `card`: selectable cards with icon and description (plans, resource types).
 * More than 6 options or long ones → `wx-select`.
 */
@Component({
  selector: 'wx-radio-group',
  imports: [WxIcon],
  host: { class: 'block' },
  template: `
    <div
      role="radiogroup"
      [class]="groupClasses()"
      [attr.aria-labelledby]="field?.labelId ?? null"
      [attr.aria-label]="field ? null : (ariaLabel() ?? null)"
      [attr.aria-describedby]="field?.describedBy() ?? null"
      [attr.aria-invalid]="isInvalid() || null"
      [attr.aria-required]="required() || null"
    >
      @for (option of options(); track option.value) {
        <label [class]="optionClasses()">
          <input
            type="radio"
            [class]="appearance() === 'list' ? 'mt-0.5 size-4 shrink-0 accent-primary' : 'sr-only'"
            [name]="groupName"
            [value]="option.value"
            [checked]="value() === option.value"
            [disabled]="disabled() || option.disabled"
            (change)="value.set(option.value)"
            (blur)="touch.emit()"
          />
          @if (option.icon) {
            <svg
              [wxIcon]="option.icon"
              aria-hidden="true"
              class="shrink-0 text-fg-muted"
              [class]="appearance() === 'card' ? 'mt-0.5 size-5' : 'size-4'"
            ></svg>
          }
          <span class="grid min-w-0 gap-0.5">
            <span class="truncate" [class.font-semibold]="appearance() === 'card'">{{
              option.label
            }}</span>
            @if (option.description && appearance() !== 'segmented') {
              <span class="text-xs text-fg-muted">{{ option.description }}</span>
            }
          </span>
        </label>
      }
    </div>
  `,
})
export class WxRadioGroup<T extends string = string> implements FormValueControl<T | null> {
  readonly value = model<T | null>(null);
  readonly options = input.required<readonly WxRadioOption<T>[]>();
  readonly appearance = input<'list' | 'segmented' | 'card'>('list');
  /** Only for `segmented`: 's' in dense toolbars. */
  readonly size = input<'s' | 'm'>('m');
  /** Accessible name if it is not inside a wx-field. */
  readonly ariaLabel = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly touch = output<void>();

  protected readonly field = inject(WxField, { optional: true });
  // Same `name` on all radios = one group for the browser (arrows included).
  protected readonly groupName = `wx-radio-${nextId++}`;

  protected readonly groupClasses = computed(() => groupStyles({ appearance: this.appearance() }));
  protected readonly optionClasses = computed(() =>
    optionStyles({ appearance: this.appearance(), size: this.size() }),
  );
  protected readonly isInvalid = computed(
    () => (this.invalid() && this.touched()) || (this.field?.isInvalid() ?? false),
  );
}
