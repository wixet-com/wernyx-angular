import { Directive, HostAttributeToken, booleanAttribute, inject, input } from '@angular/core';
import { WxField } from './field';

/**
 * A directive (not a component) because it adds no HTML: only style and attributes
 * on the native <input>/<textarea>, which keeps all its behaviour
 * (forms, validation, autocomplete…).
 *
 *   <input wxInput placeholder="…" />
 *   <textarea wxInput></textarea>
 *
 * Without <wx-field>, `wxInputDescribedBy` and `wxInputInvalid` give the description and the
 * error state (a plain `[attr.aria-…]` binding would compete with the directive's own):
 *
 *   <input wxInput aria-label="Search" [wxInputDescribedBy]="hintId" [wxInputInvalid]="tooShort()" />
 */
@Directive({
  selector: 'input[wxInput], textarea[wxInput]',
  host: {
    class:
      'h-10 w-full rounded-control border border-border bg-surface-solid px-3.5 text-sm text-fg ' +
      // textarea has no fixed height
      '[&:is(textarea)]:h-auto [&:is(textarea)]:py-2.5 ' +
      'placeholder:text-fg-muted/70 ' +
      'outline-none transition-[border-color,box-shadow] duration-150 ' +
      'hover:border-border-strong ' +
      // Focus: primary border and a thin halo, like Taiga
      'focus:border-primary focus:ring-3 focus:ring-primary/15 ' +
      'aria-invalid:border-danger aria-invalid:focus:ring-danger/15 ' +
      // readonly: the value is visible and can be copied, but it is clearly not editable
      'read-only:bg-surface-muted read-only:text-fg-muted read-only:hover:border-border read-only:focus:ring-0 ' +
      'disabled:cursor-not-allowed disabled:opacity-50',
    // Inside <wx-field>, it takes the id, description and error state from it.
    // `?.` because it can also be used on its own, without wx-field.
    '[attr.id]': 'field?.controlId ?? ownId',
    '[attr.aria-describedby]': 'field ? field.describedBy() : describedBy()',
    '[attr.aria-invalid]': '(field ? field.isInvalid() : invalid()) || null',
  },
})
export class WxInput {
  // Looks for a WxField in the parent elements. optional: if there is none, returns null instead of failing.
  protected readonly field = inject(WxField, { optional: true });

  // If the input already has its own id="…" (and there is no wx-field) we keep it.
  protected readonly ownId = inject(new HostAttributeToken('id'), { optional: true });

  /** Without wx-field: id of the element that describes the input. */
  readonly describedBy = input<string | null>(null, { alias: 'wxInputDescribedBy' });
  /** Without wx-field: marks the input as invalid. */
  readonly invalid = input(false, { alias: 'wxInputInvalid', transform: booleanAttribute });
}
