import {
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CdkConnectedOverlay } from '@angular/cdk/overlay';
import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import type { FormValueControl } from '@angular/forms/signals';
import { WxIcon } from '../icon/icon';
import { WxField } from '../forms/field';
import { WxOptionTemplate, WxSelectedTemplate } from './option-templates';
import { WX_SELECT_TEXTS } from './select-texts';
import {
  LISTBOX_CLASSES,
  OPTION_CLASSES,
  PANEL_CLASSES,
  PANEL_POSITIONS,
  STATUS_CLASSES,
  fieldBoxStyles,
} from './select-styles';

let nextId = 0;

/**
 * Regular select: it opens, an option is chosen and nothing is typed.
 *
 *   <wx-field label="Country">
 *     <wx-select [formField]="f.countryId" [options]="countries" [toValue]="byId" [stringify]="byName" />
 *   </wx-field>
 *
 * Same split as wx-combobox (Aria + CDK Overlay + Signal Forms), but the
 * trigger is a non-editable <div role="combobox"> (WAI-ARIA "select-only
 * combobox"). Aria provides: opening with click/Enter/Space/arrow, and "typeahead":
 * pressing a letter jumps to the first option starting with it.
 */
@Component({
  selector: 'wx-select',
  imports: [
    NgTemplateOutlet,
    CdkConnectedOverlay,
    Combobox,
    ComboboxPopup,
    ComboboxWidget,
    Listbox,
    Option,
    WxIcon,
  ],
  host: {
    class: 'block',
    '(focusout)': 'markTouchedOnLeave($event)',
  },
  templateUrl: './select.html',
})
export class WxSelect<T, V = T> implements FormValueControl<V | null> {
  protected readonly texts = inject(WX_SELECT_TEXTS);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly field = inject(WxField, { optional: true });

  // ---------- Signal Forms contract ----------
  readonly value = model<V | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly name = input('');
  readonly touch = output<void>();

  // ---------- Data ----------
  readonly options = input.required<readonly T[]>();
  readonly stringify = input<(item: T) => string>(String);
  // Note: it cannot be called "valueOf" (it is a method of every JS object and breaks the Angular compiler).
  readonly toValue = input<(item: T) => V>((item) => item as unknown as V);
  readonly disabledWhen = input<(item: T) => boolean>(() => false);
  readonly item = model<T | null>(null);
  /** For when the options come from an API (e.g. result.isPending()). */
  readonly loading = input(false, { transform: booleanAttribute });

  // ---------- Appearance ----------
  readonly placeholder = input<string>();
  readonly size = input<'s' | 'm'>('m');
  readonly clearable = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input<string>();

  protected readonly optionTemplate = contentChild(WxOptionTemplate);
  protected readonly selectedTemplate = contentChild(WxSelectedTemplate);

  private readonly triggerRef = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly listbox = viewChild(Listbox);

  protected readonly triggerId = this.field?.controlId ?? `wx-select-${nextId++}`;
  protected readonly expanded = signal(false);
  protected readonly positions = PANEL_POSITIONS;
  protected readonly classes = {
    panel: PANEL_CLASSES,
    listbox: LISTBOX_CLASSES,
    option: OPTION_CLASSES,
    status: STATUS_CLASSES,
  };

  protected readonly selectedItem = computed<T | null>(() => {
    const value = this.value();
    if (value == null) return null;
    const found = this.options().find((item) => this.keyOf(item) === value);
    if (found !== undefined) return found;
    const known = this.item();
    return known != null && this.keyOf(known) === value ? known : null;
  });

  protected readonly selectedKeys = computed<V[]>(() => {
    this.options();
    const value = this.value();
    return value == null ? [] : [value];
  });

  protected readonly statusText = computed(() => {
    if (this.options().length > 0) return null;
    return this.loading() ? this.texts.loading : this.texts.noResults;
  });

  protected readonly showClear = computed(
    () => this.clearable() && !this.disabled() && !this.readonly() && this.value() != null,
  );

  protected readonly isInvalid = computed(
    () => (this.invalid() && this.touched()) || (this.field?.isInvalid() ?? false),
  );

  protected readonly boxClasses = computed(() =>
    fieldBoxStyles({ size: this.size(), invalid: this.isInvalid(), disabled: this.disabled() }),
  );

  protected readonly placeholderText = computed(() => this.placeholder() ?? this.texts.placeholder);

  constructor() {
    // Same as in wx-combobox: keep [(item)] up to date.
    let previous: V | null = null;
    effect(() => {
      const value = this.value();
      const selected = this.selectedItem();
      untracked(() => {
        if (selected !== null && selected !== this.item()) this.item.set(selected);
        if (value == null && previous != null) this.item.set(null);
        if (value != null && selected === null && !this.loading() && isDevMode()) {
          console.warn(`[wx-select] value ${String(value)} is not in the options.`);
        }
        previous = value;
      });
    });

    afterRenderEffect(() => {
      const listbox = this.listbox();
      if (!listbox) return;
      listbox.activeDescendant();
      listbox.scrollActiveItemIntoView({ block: 'nearest' });
    });
  }

  focus(options?: FocusOptions): void {
    this.triggerRef().nativeElement.focus(options);
  }

  protected keyOf(item: T): V {
    return this.toValue()(item);
  }

  protected textOf(item: T): string {
    return this.stringify()(item);
  }

  protected isOptionDisabled(item: T): boolean {
    return this.disabledWhen()(item);
  }

  protected selectPicked(keys: V[]): void {
    const key = keys.at(-1);
    if (key === undefined) return; // the listbox clearing, not the user
    const picked = this.options().find((item) => this.keyOf(item) === key);
    if (picked === undefined) return;
    this.item.set(picked);
    this.value.set(key);
    this.expanded.set(false);
  }

  protected closeIfAlreadySelected(item: T): void {
    if (!this.isOptionDisabled(item) && this.keyOf(item) === this.value()) this.expanded.set(false);
  }

  protected clearWithKeyboard(event: KeyboardEvent): void {
    // With the panel closed, Delete or Backspace clear the selection (they replace the × button,
    // which is outside the Tab order).
    if (
      (event.key === 'Delete' || event.key === 'Backspace') &&
      !this.expanded() &&
      this.showClear()
    ) {
      event.preventDefault();
      this.clear();
    }
  }

  protected toggleFromBox(event: MouseEvent): void {
    if (this.disabled() || this.readonly()) return;
    const trigger = this.triggerRef().nativeElement;
    // Inside the trigger Aria already opens/closes; outside (icon, margins) we do it.
    if (trigger.contains(event.target as Node)) return;
    trigger.focus();
    this.expanded.update((open) => !open);
  }

  protected clear(): void {
    this.item.set(null);
    this.value.set(null);
    this.expanded.set(false);
    this.triggerRef().nativeElement.focus();
  }

  protected markTouchedOnLeave(event: FocusEvent): void {
    if (this.host.nativeElement.contains(event.relatedTarget as Node | null)) return;
    this.touch.emit();
  }
}
