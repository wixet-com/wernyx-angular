import { Component, input } from '@angular/core';
import { WxIcon } from '../icon/icon';
import { WxLanguageSwitch } from '../language-switch/language-switch';
import { WxLogo } from '../logo/logo';

/**
 * Sign-in screen: the form on the left and, on desktop, the
 * brand panel on the right. The page provides the form (and its `<h1>`); the
 * layout provides the logo, the language switch and the brand.
 *
 *   <wx-auth-layout product="console" [headline]="'auth.brand.headline' | t" [features]="features()">
 *     <h1>…</h1>
 *     <form>…</form>
 *     <ng-container wxAuthFooter>© Wixet · {{ 'auth.footer' | t }}</ng-container>
 *   </wx-auth-layout>
 *
 * `headline` and `features` arrive already translated: the library does not know
 * each product's texts.
 */
@Component({
  selector: 'wx-auth-layout',
  imports: [WxIcon, WxLanguageSwitch, WxLogo],
  host: { class: 'block' },
  template: `
    <main class="grid min-h-dvh bg-surface lg:grid-cols-2">
      <div class="flex min-w-0 flex-col px-6 py-6 sm:px-12 sm:py-8">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <wx-logo [product]="product()" [brand]="brand()" />
          <wx-language-switch />
        </div>

        <section class="mx-auto my-auto w-full max-w-sm py-12">
          <ng-content />
        </section>

        <p class="m-0 text-xs text-fg-muted"><ng-content select="[wxAuthFooter]" /></p>
      </div>

      <aside
        aria-hidden="true"
        class="hidden items-center bg-(--ui-brand-panel) px-12 text-(--ui-brand-panel-fg) lg:flex xl:px-20"
      >
        @if (headline() || features().length) {
          <div class="grid w-full max-w-lg gap-8 border-t-2 border-brand py-8">
            @if (headline(); as headline) {
              <p class="m-0 text-4xl font-bold leading-tight tracking-tight">{{ headline }}</p>
            }
            @if (features().length) {
              <ul class="m-0 grid list-none gap-4 p-0">
                @for (feature of features(); track feature) {
                  <li class="flex items-start gap-3 text-sm leading-6">
                    <svg wxIcon="check" class="mt-1 size-4 shrink-0 text-brand"></svg>
                    {{ feature }}
                  </li>
                }
              </ul>
            }
          </div>
        }
      </aside>
    </main>
  `,
})
export class WxAuthLayout {
  /** Brand name shown alongside the symbol. */
  readonly brand = input('Wernyx');
  /** Product name next to the logo ("console", "lab"…). */
  readonly product = input<string>();
  /** Brand panel headline, already translated. */
  readonly headline = input<string>();
  /** Product benefits, already translated (with a check mark each). */
  readonly features = input<readonly string[]>([]);
}
