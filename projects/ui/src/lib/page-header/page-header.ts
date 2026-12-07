import { Component, Directive, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../i18n/pipes';
import { WxBreadcrumbs, type WxBreadcrumb } from '../breadcrumbs/breadcrumbs';
import { WxSkeletonDirective } from '../skeleton/skeleton';
import { WxIcon } from '../icon/icon';

/**
 * Page header: the ONLY <h1> of each page, with an optional description,
 * back link and actions on the right.
 *
 *   <wx-page-header heading="Collections" description="Organize videos…">
 *     <button wxButton wxPageHeaderActions>Create collection</button>
 *   </wx-page-header>
 *
 *   <wx-page-header [heading]="collection.name" back="/emotions" backLabel="Collections" />
 *
 * Every page uses it so that title, sizes and spacing are identical.
 * Do not put "eyebrow" badges above the title: the console header and the
 * back link already give the context.
 */
@Component({
  selector: 'wx-page-header',
  imports: [WxIcon, RouterLink, TranslatePipe, WxBreadcrumbs, WxSkeletonDirective],
  host: { class: 'block' },
  template: `
    @if (breadcrumbs()?.length) {
      <wx-breadcrumbs class="mb-3 block" [items]="breadcrumbs()!" />
    } @else if (back()) {
      <a
        [routerLink]="back()"
        class="mb-3 inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-fg-muted no-underline outline-none transition-colors hover:text-primary focus-visible:ring-3 focus-visible:ring-focus/30"
      >
        <svg wxIcon="arrow-left" class="size-4" aria-hidden="true"></svg>
        {{ backLabel() || ('ui.back' | t) }}
      </a>
    }
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div class="min-w-0">
        <h1
          class="m-0 break-words text-2xl font-bold sm:text-[1.75rem] sm:leading-9"
          [wxSkeleton]="loading()"
        >
          {{ heading() }}
          @if (count()) {
            <span class="font-normal text-fg-muted tabular-nums">({{ count() }})</span>
          }
        </h1>
        @if (description()) {
          <p class="m-0 mt-1.5 max-w-2xl text-sm text-fg-muted">{{ description() }}</p>
        }
        <ng-content />
      </div>
      <div class="flex shrink-0 flex-wrap items-center gap-2 empty:hidden">
        <ng-content select="[wxPageHeaderActions]" />
      </div>
    </div>
  `,
})
export class WxPageHeader {
  readonly heading = input.required<string>();
  readonly description = input<string>();
  /** The title is not final yet (e.g. the user's name is missing): it renders as a skeleton. */
  readonly loading = input(false);
  /** Number of items already formatted ("12", "25+"); for pages that are a listing. */
  readonly count = input<string | null>();
  /** Breadcrumbs (the usual choice on detail pages). If present, they replace the "back" link. */
  readonly breadcrumbs = input<readonly WxBreadcrumb[]>();
  /** routerLink of the "back" link. Without it, the link is not rendered. */
  readonly back = input<string | readonly unknown[]>();
  /** Text of the back link; "Back" in the active language by default. */
  readonly backLabel = input<string>();
}

/** Marks an element as a header action (it goes on the right). */
@Directive({ selector: '[wxPageHeaderActions]' })
export class WxPageHeaderActions {}
