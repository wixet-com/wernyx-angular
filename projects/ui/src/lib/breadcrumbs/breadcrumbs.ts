import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../i18n';
import { WxSkeletonDirective } from '../skeleton/skeleton';
import { WxIcon } from '../icon/icon';

export interface WxBreadcrumb {
  readonly label: string;
  /** routerLink. The last item (the current page) does not have one. */
  readonly link?: string | readonly unknown[];
  /** The text has not arrived yet (e.g. a resource name): it renders as a skeleton. */
  readonly loading?: boolean;
}

/**
 * Breadcrumbs: where you are within the service. <nav> + <ol>, and the current page
 * with aria-current="page" (WAI-ARIA pattern).
 *
 *   <wx-breadcrumbs [items]="[{ label: 'Emotion analysis', link: '/emotions' }, { label: name }]" />
 *
 * Usually passed to wx-page-header ([breadcrumbs]).
 */
@Component({
  selector: 'wx-breadcrumbs',
  imports: [WxIcon, RouterLink, WxSkeletonDirective],
  template: `
    <nav [attr.aria-label]="i18n.t('ui.breadcrumbs')">
      <ol class="m-0 flex list-none flex-wrap items-center gap-1 p-0 text-sm">
        @for (item of items(); track $index; let last = $last) {
          <li class="flex min-w-0 items-center gap-1">
            @if (item.loading) {
              <span class="text-fg-muted" wxSkeleton="Resource name"></span>
            } @else if (item.link && !last) {
              <a
                [routerLink]="item.link"
                class="truncate rounded-md font-semibold text-primary no-underline outline-none hover:underline focus-visible:ring-3 focus-visible:ring-focus/30"
              >
                {{ item.label }}
              </a>
            } @else {
              <span class="truncate text-fg-muted" [attr.aria-current]="last ? 'page' : null">
                {{ item.label }}
              </span>
            }
            @if (!last) {
              <svg
                wxIcon="chevron-right"
                aria-hidden="true"
                class="size-3.5 shrink-0 text-fg-muted"
              ></svg>
            }
          </li>
        }
      </ol>
    </nav>
  `,
})
export class WxBreadcrumbs {
  readonly items = input.required<readonly WxBreadcrumb[]>();
  protected readonly i18n = inject(I18n);
}
