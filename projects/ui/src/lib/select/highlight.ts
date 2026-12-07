import { Component, computed, input } from '@angular/core';
import { splitMatches } from './text-match';

/**
 * Highlights the part of `text` that matches `query` (ignoring accents and case).
 *
 *   <wx-highlight [text]="user.name" [query]="query" />
 *
 * Inside a wxOption template you have `query` in the context: let-query="query".
 */
@Component({
  selector: 'wx-highlight',
  // All on one line on purpose: line breaks between blocks create
  // spaces in the HTML, and "Español" would read "Espa ñol" (also in the screen reader).
  // (prettier-ignore: Prettier would split it into several lines.)
  // prettier-ignore
  template: `@for (part of parts(); track $index) {@if (part.match) {<mark class="rounded-xs bg-brand-soft font-semibold text-primary">{{ part.text }}</mark>} @else {{{ part.text }}}}`,
})
export class WxHighlight {
  readonly text = input.required<string>();
  readonly query = input('');
  protected readonly parts = computed(() => splitMatches(this.text(), this.query()));
}
