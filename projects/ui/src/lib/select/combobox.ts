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
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkConnectedOverlay } from '@angular/cdk/overlay';
import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import type { FormValueControl } from '@angular/forms/signals';
import { WxField } from '../forms/field';
import { WxHighlight } from './highlight';
import { WxOptionTemplate, WxSelectedTemplate } from './option-templates';
import { WxSearchSource, isSearchSource } from './search-source';
import { WX_SELECT_TEXTS } from './select-texts';
import {
  LISTBOX_CLASSES,
  OPTION_CLASSES,
  PANEL_CLASSES,
  PANEL_POSITIONS,
  STATUS_CLASSES,
  STATUS_ERROR_CLASSES,
  fieldBoxStyles,
} from './select-styles';
import { normalize } from './text-match';
import { WxIcon } from '../icon/icon';

let nextId = 0;

/**
 * Select with search (autocomplete). Local or remote depending on what `options` receives:
 *
 *   <!-- Array: the component filters -->
 *   <wx-combobox [formField]="f.countryId" [options]="countries" [toValue]="byId" [stringify]="byName" />
 *
 *   <!-- wxSearch(): the server filters (see search-source.ts) -->
 *   <wx-combobox [formField]="f.ownerId" [options]="users" [toValue]="byId" [stringify]="byName" />
 *
 * Pieces:
 *  - Angular Aria `ngCombobox` on the <input>: roles, aria-expanded, aria-activedescendant
 *    and forwards the keys (arrows, Enter, Home/End) to the list.
 *  - Angular Aria `ngListbox` + `ngOption`: the list, the active option and the selection.
 *  - CDK Overlay: renders the floating panel, with the field's width, and moves it up if it does not fit below.
 *  - Signal Forms: implements FormValueControl, so [formField] is enough.
 *
 * Generics: T = type of each option (User), V = what is stored in the form (the id).
 */
@Component({
  selector: 'wx-combobox',
  imports: [
    NgTemplateOutlet,
    CdkConnectedOverlay,
    Combobox,
    ComboboxPopup,
    ComboboxWidget,
    Listbox,
    Option,
    WxHighlight,
    WxIcon,
  ],
  host: {
    class: 'block',
    // focusout bubbles (blur does not): we learn when focus leaves ANY part of the component
    '(focusout)': 'commitOnLeave($event)',
  },
  templateUrl: './combobox.html',
})
export class WxCombobox<T, V = T> implements FormValueControl<V | null> {
  protected readonly texts = inject(WX_SELECT_TEXTS);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly field = inject(WxField, { optional: true });

  // ---------- Signal Forms contract (FormValueControl) ----------
  // [formField] fills these inputs by itself and listens to `value` and `touch`.
  /** What is stored in the form (with toValue, usually the id). null = nothing chosen. */
  readonly value = model<V | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly name = input('');
  /** Emitted when leaving the field: Signal Forms marks it as "touched". */
  readonly touch = output<void>();

  // ---------- Data ----------
  /** Array (the component filters) or wxSearch() (the server filters). */
  readonly options = input.required<readonly T[] | WxSearchSource<T>>();
  /** Text version of an option: input, filter and screen reader. Essential with objects. */
  readonly stringify = input<(item: T) => string>(String);
  /** Which part of the option goes to the form. Defaults to the whole option. */
  // Note: it cannot be called "valueOf" (it is a method of every JS object and breaks the Angular compiler).
  readonly toValue = input<(item: T) => V>((item) => item as unknown as V);
  readonly disabledWhen = input<(item: T) => boolean>(() => false);
  /**
   * The complete selected object. Use it with [(item)]:
   *  - to read it (show its role elsewhere, for example);
   *  - to provide it when editing in remote mode, when `value` arrives (id 7) but
   *    that user is not in the options yet because nobody has searched.
   */
  readonly item = model<T | null>(null);
  /** Debounced search text. In remote mode it is also sent to wxSearch. */
  readonly query = model('');

  // ---------- Appearance and behavior ----------
  readonly placeholder = input<string>();
  readonly size = input<'s' | 'm'>('m');
  readonly clearable = input(true, { transform: booleanAttribute });
  readonly debounce = input(300);
  // Not called minLength: Signal Forms uses that name for the minimum length of the VALUE.
  readonly minQueryLength = input(0);
  /** Only if it is NOT inside a <wx-field> (which already provides the label). */
  readonly ariaLabel = input<string>();

  // ---------- Optional consumer templates ----------
  protected readonly optionTemplate = contentChild(WxOptionTemplate);
  protected readonly selectedTemplate = contentChild(WxSelectedTemplate);

  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly listbox = viewChild(Listbox);

  // ---------- Internal state ----------
  protected readonly inputId = this.field?.controlId ?? `wx-combobox-${nextId++}`;
  /** Text of the <input> (shared with Aria through [(value)]). */
  protected readonly text = signal('');
  /** What the USER has typed. null = not typing (the input shows the selection). */
  protected readonly typed = signal<string | null>(null);
  protected readonly expanded = signal(false);
  protected readonly focused = signal(false);
  protected readonly positions = PANEL_POSITIONS;
  protected readonly classes = {
    panel: PANEL_CLASSES,
    listbox: LISTBOX_CLASSES,
    option: OPTION_CLASSES,
    status: STATUS_CLASSES,
    statusError: STATUS_ERROR_CLASSES,
  };

  protected readonly source = computed(() => {
    const options = this.options();
    return isSearchSource(options) ? options : null;
  });

  /** Options currently visible in the list. */
  protected readonly visible = computed<readonly T[]>(() => {
    const options = this.options();
    if (isSearchSource(options)) return options.options();
    const needle = normalize(this.typed() ?? '');
    if (!needle) return options;
    return options.filter((item) => normalize(this.textOf(item)).includes(needle));
  });

  /**
   * The object matching `value`. Lookup order:
   *  1. in the current options;
   *  2. in `item` (the last chosen one, or the one given by the parent), if it matches;
   *  3. unknown → null (and String(value) is shown, see displayText).
   */
  protected readonly selectedItem = computed<T | null>(() => {
    const value = this.value();
    if (value == null) return null;
    const found = this.optionList().find((item) => this.keyOf(item) === value);
    if (found !== undefined) return found;
    const known = this.item();
    return known != null && this.keyOf(known) === value ? known : null;
  });

  /**
   * What is passed to the listbox as selected. It reads visible() on purpose: the
   * listbox "forgets" the selection if the option disappears when filtering, and
   * this way we give it back when it reappears.
   */
  protected readonly selectedKeys = computed<V[]>(() => {
    this.visible();
    const value = this.value();
    return value == null ? [] : [value];
  });

  protected readonly loading = computed(() => this.source()?.loading() ?? false);

  protected readonly status = computed<'minLength' | 'error' | 'loading' | 'empty' | null>(() => {
    const source = this.source();
    const typed = this.typed() ?? '';
    if (source) {
      if (typed.length > 0 && typed.length < this.minQueryLength()) return 'minLength';
      if (source.error()) return 'error';
      if (source.loading() && this.visible().length === 0) return 'loading';
    }
    return this.visible().length === 0 ? 'empty' : null;
  });

  protected readonly statusText = computed(() => {
    switch (this.status()) {
      case 'minLength':
        return this.texts.minLength(this.minQueryLength());
      case 'error':
        return this.texts.error;
      case 'loading':
        return this.texts.loading;
      case 'empty':
        return this.texts.noResults;
      default:
        return null;
    }
  });

  /** Show the wxSelected template over the input (only without focus: with focus, text is typed). */
  protected readonly showSelectedTemplate = computed(
    () => !!this.selectedTemplate() && !this.focused() && this.selectedItem() !== null,
  );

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
    // 1. When the user is NOT typing, the input shows the selection.
    effect(() => {
      if (this.typed() !== null) return;
      const selected = this.selectedItem();
      const value = this.value();
      this.text.set(selected !== null ? this.textOf(selected) : value != null ? String(value) : '');
    });

    // 2. Keep [(item)] up to date and warn (only in development) if there is a value without an object.
    let previous: V | null = null;
    effect(() => {
      const value = this.value();
      const selected = this.selectedItem();
      untracked(() => {
        if (selected !== null && selected !== this.item()) this.item.set(selected);
        if (value == null && previous != null) this.item.set(null); // e.g. form.reset()
        if (value != null && selected === null && isDevMode()) {
          console.warn(
            `[wx-combobox] value ${String(value)} is not in the options: pass the object with [(item)].`,
          );
        }
        previous = value;
      });
    });

    // 3. Debounce: `query` only changes when the user stops typing for `debounce` ms.
    //    onCleanup cancels the previous timer if another key arrives too early.
    //    It is based on `typed` (what the user types), NOT on `text`: this way choosing an
    //    option (which changes the input text) does not trigger a search.
    effect((onCleanup) => {
      const typed = this.typed() ?? '';
      if (typed.length > 0 && typed.length < this.minQueryLength()) return;
      const delay = typed === '' ? 0 : this.debounce();
      const timer = setTimeout(() => {
        this.query.set(typed);
        this.source()?.query.set(typed);
      }, delay);
      onCleanup(() => clearTimeout(timer));
    });

    // 4. Remote mode: the first time it opens, search is enabled (and it searches with '').
    effect(() => {
      if (this.expanded()) this.source()?.enabled.set(true);
    });

    // 5. Announce to the screen reader how many results there are, or whether it is loading / failed.
    //    With a small delay so as not to announce on every key.
    effect((onCleanup) => {
      if (!this.expanded()) return;
      const message = this.statusText() ?? this.texts.results(this.visible().length);
      const timer = setTimeout(() => this.announcer.announce(message, 'polite'), 500);
      onCleanup(() => clearTimeout(timer));
    });

    // 6. When moving with the arrows, keep the active option always in view.
    //    afterRenderEffect: runs after rendering, when the option already exists in the DOM.
    afterRenderEffect(() => {
      const listbox = this.listbox();
      if (!listbox) return;
      listbox.activeDescendant(); // dependency: reruns every time the active option changes
      listbox.scrollActiveItemIntoView({ block: 'nearest' });
    });
  }

  /** For Signal Forms: allows focusing the first field with an error on submit. */
  focus(options?: FocusOptions): void {
    this.inputRef().nativeElement.focus(options);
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

  private optionList(): readonly T[] {
    const options = this.options();
    return isSearchSource(options) ? options.options() : options;
  }

  // ---------- Events ----------

  protected updateTyped(event: Event): void {
    // We read from the event and not from `text`: this way we do not depend on the order in which
    // Aria and we listen to the same event.
    this.typed.set((event.target as HTMLInputElement).value);
  }

  /** The listbox reports the selection (click or Enter on the active option). */
  protected selectPicked(keys: V[]): void {
    const key = keys.at(-1);
    // [] arrives when the listbox clears a selection that is no longer in the list
    // when filtering: it does NOT mean the user cleared anything, so we ignore it.
    if (key === undefined) return;
    const picked = this.visible().find((item) => this.keyOf(item) === key);
    if (picked === undefined) return;
    this.item.set(picked);
    this.value.set(key);
    this.typed.set(null);
    this.expanded.set(false);
  }

  protected closeIfAlreadySelected(item: T): void {
    // Click on the option that was ALREADY chosen: the listbox does not emit a change, but the
    // user expects it to close anyway.
    if (!this.isOptionDisabled(item) && this.keyOf(item) === this.value()) {
      this.typed.set(null);
      this.expanded.set(false);
    }
  }

  protected discardTypedOnEscape(event: KeyboardEvent): void {
    // Aria closes the panel with Escape. If it was already closed, Escape discards the typed text
    // (WAI-ARIA pattern). If Aria already handled it, it will have called preventDefault.
    if (event.key === 'Escape' && !this.expanded() && !event.defaultPrevented) {
      this.typed.set(null);
    }
  }

  protected toggleFromBox(event: MouseEvent): void {
    if (this.disabled() || this.readonly()) return;
    // Click anywhere in the box (icons included) focuses the input and opens/closes
    this.inputRef().nativeElement.focus();
    if (event.target === this.inputRef().nativeElement) this.expanded.set(true);
    else this.expanded.update((open) => !open);
  }

  protected clear(): void {
    this.item.set(null);
    this.value.set(null);
    this.typed.set(null);
    this.expanded.set(false);
    this.inputRef().nativeElement.focus();
  }

  protected commitOnLeave(event: FocusEvent): void {
    // If focus moves to another part of the component itself (e.g. the panel), it has not left
    if (this.host.nativeElement.contains(event.relatedTarget as Node | null)) return;
    this.focused.set(false);

    const typed = this.typed();
    if (typed !== null) {
      // Leaving with the input empty = clear. Leaving with partial text = go back to the selection.
      if (typed.trim() === '') {
        this.item.set(null);
        this.value.set(null);
      }
      this.typed.set(null);
    }
    this.touch.emit();
  }
}
