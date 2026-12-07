import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { I18n } from '../i18n/i18n';
import { WxCopyButton } from '../copy-button/copy-button';

/**
 * Code or technical text to read and copy: API usage examples, the JSON of
 * a response, a command.
 *
 *   <wx-code-block language="bash" [code]="curlExample()" />
 *   <wx-code-block language="json" [code]="result() | json" wrap />
 *
 * - Copy button always visible (phones have no "hover").
 * - No syntax highlighting on purpose: it would add a heavy library for
 *   little gain in a console. Monospaced, high contrast and horizontal scroll.
 * - The scrolling block is focusable (tabindex="0") so it can be scrolled with
 *   the keyboard, and it has a name ("bash code").
 */
@Component({
  selector: 'wx-code-block',
  imports: [WxCopyButton],
  host: {
    class: 'block overflow-hidden rounded-control border border-border bg-surface-muted',
  },
  template: `
    <div class="flex h-9 items-center justify-between gap-2 border-b border-border pr-1 pl-3">
      <span class="truncate font-mono text-xs text-fg-muted">{{ language() }}</span>
      <button [wxCopy]="code()" [label]="i18n.t('ui.code.copy')"></button>
    </div>
    <pre
      tabindex="0"
      [attr.aria-label]="name()"
      class="m-0 max-h-[28rem] overflow-auto p-3 font-mono text-[0.8125rem]/relaxed text-fg outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus/30"
      [class.whitespace-pre-wrap]="wrap()"
      [class.break-words]="wrap()"
    ><code>{{ code() }}</code></pre>
  `,
})
export class WxCodeBlock {
  readonly code = input.required<string>();
  /** Shown in the header ("json", "bash", "python"). */
  readonly language = input<string>();
  /** Accessible name. By default, "Code" + language. */
  readonly label = input<string>();
  /** Wrap long lines instead of scrolling (JSON, logs). */
  readonly wrap = input(false, { transform: booleanAttribute });

  protected readonly i18n = inject(I18n);
  protected readonly name = computed(
    () => this.label() ?? this.i18n.t('ui.code.label', { language: this.language() ?? '' }).trim(),
  );
}
