import { DOCUMENT, DestroyRef, inject, signal, type Signal } from '@angular/core';

/** Phone screens (below Tailwind's `sm`). */
export const WX_MOBILE_QUERY = '(max-width: 639.98px)';

/**
 * A media query as a signal, for when CSS is not enough and something else has to
 * be rendered (not just restyled): e.g. cards instead of a table on a phone.
 *
 *   protected readonly mobile = injectMediaQuery(WX_MOBILE_QUERY);
 *
 * Without matchMedia (tests with jsdom) it always returns false.
 */
export function injectMediaQuery(query: string): Signal<boolean> {
  const list = inject(DOCUMENT).defaultView?.matchMedia?.(query);
  const matches = signal(list?.matches ?? false);
  if (list) {
    const update = (event: MediaQueryListEvent) => matches.set(event.matches);
    list.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => list.removeEventListener('change', update));
  }
  return matches.asReadonly();
}
