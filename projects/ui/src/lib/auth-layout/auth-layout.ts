import { Component, input } from '@angular/core';
import { WxIcon } from '../icon/icon';
import { WxLanguageSwitch } from '../language-switch/language-switch';
import { WxLogo } from '../logo/logo';

/**
 * Wixet sign-in screen: the form on the left and, on desktop, the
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
    <main class="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div class="flex flex-col px-6 py-8 sm:px-12">
        <div class="flex items-center justify-between gap-4">
          <wx-logo [product]="product()" />
          <wx-language-switch />
        </div>

        <section class="mx-auto my-auto w-full max-w-sm py-12">
          <ng-content />
        </section>

        <p class="m-0 text-xs text-fg-muted"><ng-content select="[wxAuthFooter]" /></p>
      </div>

      <!-- Brand panel: the only place with the "showcase" identity of
           wixet.com (deep teal and grid). Decorative: it only describes the
           product, without made-up status data. -->
      <aside
        aria-hidden="true"
        class="relative m-3 hidden overflow-hidden rounded-card bg-(--wx-teal-900) lg:flex lg:flex-col lg:justify-end"
      >
        <div
          class="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-size-[36px_36px] mask-[radial-gradient(ellipse_at_top_right,black,transparent_70%)]"
        ></div>
        <div
          class="absolute -right-24 -top-24 size-96 rounded-full bg-(--wx-sky-500)/25 blur-3xl"
        ></div>

        <div class="relative grid gap-8 p-12 xl:p-16">
          @if (headline(); as headline) {
            <p class="m-0 max-w-md text-3xl font-bold leading-tight tracking-tight text-white">
              {{ headline }}
            </p>
          }
          @if (features().length) {
            <ul class="m-0 grid max-w-md list-none gap-3 p-0">
              @for (feature of features(); track feature) {
                <li class="flex items-center gap-3 text-sm text-white/85">
                  <span
                    class="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 text-(--wx-mint)"
                  >
                    <svg wxIcon="check" class="size-4"></svg>
                  </span>
                  {{ feature }}
                </li>
              }
            </ul>
          }
        </div>
      </aside>
    </main>
  `,
})
export class WxAuthLayout {
  /** Product name next to the logo ("console", "lab"…). */
  readonly product = input<string>();
  /** Brand panel headline, already translated. */
  readonly headline = input<string>();
  /** Product benefits, already translated (with a check mark each). */
  readonly features = input<readonly string[]>([]);
}
