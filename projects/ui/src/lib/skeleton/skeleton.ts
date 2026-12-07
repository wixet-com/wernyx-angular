import { Component, Directive, computed, input, numberAttribute } from '@angular/core';

/**
 * SKELETON: the placeholder with the shape of the content to come, while loading.
 * Better than a "Loading…" text: the page does not jump when the data arrives.
 *
 * Three ways to use it, from most to least common:
 *
 * 1. On the REAL content (like Taiga's tuiSkeleton): the element itself
 *    becomes a skeleton with its size. If it has no text yet, pass a sample
 *    one with the approximate length:
 *
 *      <h2 [wxSkeleton]="loading()">{{ collection()?.name }}</h2>
 *      <p [wxSkeleton]="loading() && 'Created on 3 Oct 2026'">{{ date() }}</p>
 *
 * 2. Standalone blocks sized with classes:
 *
 *      <wx-skeleton class="size-10 rounded-control" />
 *
 * 3. Paragraph of N lines (the last one shorter):
 *
 *      <wx-skeleton-lines [lines]="3" />
 *
 * Accessibility: the skeleton is decorative. The loading CONTAINER has
 * role="status" and aria-label ("Loading videos"), or aria-busy="true".
 */
@Component({
  selector: 'wx-skeleton',
  host: {
    'aria-hidden': 'true',
    class: 'wx-shimmer block rounded-md',
  },
  template: ``,
})
export class WxSkeleton {}

/** Skeleton paragraph: `lines` lines of text, the last one at 60 %. */
@Component({
  selector: 'wx-skeleton-lines',
  host: { 'aria-hidden': 'true', class: 'grid gap-2' },
  template: `
    @for (line of rows(); track $index; let last = $last) {
      <span
        class="wx-shimmer block h-3 rounded-md"
        [class.w-3/5]="last && rows().length > 1"
      ></span>
    }
  `,
})
export class WxSkeletonLines {
  readonly lines = input(3, { transform: numberAttribute });
  protected readonly rows = computed(() => Array.from({ length: Math.max(1, this.lines()) }));
}

/**
 * Turns the element into a skeleton while the value is "truthy".
 * - `true`: uses the current content to give it size.
 * - a text: also uses it as sample content if the element is empty.
 * - `false` / `''` / null: the normal content is shown.
 * While active, the content is also hidden from the screen reader.
 */
@Directive({
  selector: '[wxSkeleton]',
  host: {
    '[class.wx-shimmer]': 'active()',
    '[class.wx-skeleton-active]': 'active()',
    '[attr.data-wx-skeleton]': 'sample()',
    '[attr.aria-hidden]': 'active() || null',
  },
})
export class WxSkeletonDirective {
  readonly wxSkeleton = input<boolean | string | null | undefined>(false);
  protected readonly active = computed(() => !!this.wxSkeleton());
  protected readonly sample = computed(() => {
    const value = this.wxSkeleton();
    return typeof value === 'string' && value ? value : null;
  });
}

export const WX_SKELETON = [WxSkeleton, WxSkeletonLines, WxSkeletonDirective] as const;
