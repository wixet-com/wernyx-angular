import { Component, inject } from '@angular/core';
import { I18n } from '../i18n/i18n';
import { LOCALES, LOCALE_NAMES } from '../i18n/locales';

/**
 * Compact language switch (segmented control "ES · EN"), for places without a
 * user menu such as the login. Each button is named in ITS own language and with its
 * `lang`, so the screen reader pronounces it correctly.
 *
 *   <wx-language-switch />
 */
@Component({
  selector: 'wx-language-switch',
  host: { role: 'group', class: 'inline-flex gap-0.5 rounded-control bg-surface-muted p-0.5' },
  template: `
    @for (locale of locales; track locale) {
      <button
        type="button"
        [attr.lang]="locale"
        [attr.aria-label]="names[locale]"
        [attr.aria-pressed]="i18n.locale() === locale"
        class="h-7 cursor-pointer rounded-control border border-transparent px-2.5 text-xs font-bold uppercase text-fg-muted outline-none transition-colors hover:text-fg focus-visible:ring-3 focus-visible:ring-focus/30 aria-pressed:border-border aria-pressed:bg-surface aria-pressed:text-heading"
        (click)="i18n.setLocale(locale)"
      >
        {{ locale }}
      </button>
    }
  `,
})
export class WxLanguageSwitch {
  protected readonly i18n = inject(I18n);
  protected readonly locales = LOCALES;
  protected readonly names = LOCALE_NAMES;
}
