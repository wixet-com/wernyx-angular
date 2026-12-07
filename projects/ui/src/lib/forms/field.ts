import { Component, booleanAttribute, computed, input } from '@angular/core';

let nextId = 0;

/**
 * Label + hint + error around a control.
 *
 *   <wx-field label="Name" hint="Only your team sees it">
 *     <input wxInput />
 *   </wx-field>
 *
 * Accessibility (what matters in this component):
 *  - <label for="id"> points to the input → clicking the label focuses the input
 *    and the screen reader announces "Name".
 *  - The hint/error do NOT go inside the <label> (the previous version did that and
 *    they ended up as part of the field name). They are linked with
 *    aria-describedby and read as a separate description.
 *  The input gets those ids by injecting this component (see input.ts).
 */
@Component({
  selector: 'wx-field',
  // content-start: if the field is in a grid next to a taller one (e.g. one
  // with an error message), its rows are not stretched; so the input does not grow.
  host: { class: 'grid content-start gap-1.5' },
  template: `
    <label [id]="labelId" [attr.for]="controlId" class="text-sm font-semibold text-fg">{{
      label()
    }}</label>

    <ng-content />

    @if (error()) {
      <p [id]="messageId" class="m-0 text-xs text-danger">{{ error() }}</p>
    } @else if (hint()) {
      <p [id]="messageId" class="m-0 text-xs text-fg-muted">{{ hint() }}</p>
    }
  `,
})
export class WxField {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly error = input<string>();
  /**
   * Marks the control as invalid WITHOUT its own message. For when the error is
   * explained elsewhere (e.g. "wrong email or password" affects both
   * fields of a login and is shown once, in a wx-notification).
   */
  readonly invalid = input(false, { transform: booleanAttribute });

  // Unique ids per instance so that two fields on the same page do not clash
  readonly controlId = `wx-field-${nextId++}`;
  readonly messageId = `${this.controlId}-message`;
  // `for` only works with native controls (input, select…). Controls
  // built with a <div role="combobox"> are linked with aria-labelledby="labelId".
  readonly labelId = `${this.controlId}-label`;

  readonly describedBy = computed(() => (this.error() || this.hint() ? this.messageId : null));
  readonly isInvalid = computed(() => this.invalid() || !!this.error());
}
