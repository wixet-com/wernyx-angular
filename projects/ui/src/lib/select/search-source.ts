import { Signal, WritableSignal, computed, signal } from '@angular/core';

/**
 * What the combobox needs to search remotely. It is its own minimal interface,
 * so the component knows nothing about TanStack, httpResource, etc.
 */
export interface WxSearchSource<T> {
  /** Written by the combobox (with the debounce already applied). */
  readonly query: WritableSignal<string>;
  /** Becomes true the first time the dropdown opens (see `enabled` below). */
  readonly enabled: WritableSignal<boolean>;
  readonly options: Signal<readonly T[]>;
  readonly loading: Signal<boolean>;
  readonly error: Signal<unknown>;
}

/** What your connection function receives. */
export interface WxSearchParams {
  /** Text to search. Starts at '' (opening without typing searches with ''). */
  readonly query: Signal<string>;
  /**
   * false until the user opens the dropdown for the first time. Pass it as
   * `enabled` to your query so as not to fire a request for each combobox when the
   * page loads, even if nobody opens it.
   */
  readonly enabled: Signal<boolean>;
}

/** What your connection function returns: functions that read signals from your library. */
export interface WxSearchConnection<T> {
  options: () => readonly T[] | null | undefined;
  loading: () => boolean;
  error?: () => unknown;
}

/**
 * Adapts ANY signal-based data source to what <wx-combobox> understands.
 *
 * With TanStack Query (what orval generates follows the same idea):
 *
 *   users = wxSearch(({ query, enabled }) => {
 *     const result = injectQuery(() => ({
 *       queryKey: ['users', query()],
 *       queryFn: () => api.searchUsers(query()),
 *       enabled: enabled(),
 *       placeholderData: keepPreviousData, // the list does not flicker on each key
 *     }));
 *     return {
 *       options: () => result.data(),
 *       loading: () => result.isFetching(), // isFetching, not isLoading: isLoading is only true on the 1st load
 *       error: () => result.error(),
 *     };
 *   });
 *
 * With Angular's httpResource:
 *
 *   users = wxSearch(({ query, enabled }) => {
 *     const res = httpResource<User[]>(() => (enabled() ? `/api/users?q=${query()}` : undefined));
 *     return { options: () => res.value(), loading: () => res.isLoading(), error: () => res.error() };
 *   });
 *
 * And in the template: <wx-combobox [options]="users" … />
 *
 * Important: call it when declaring a component property (injection
 * context), because injectQuery/httpResource need it.
 */
export function wxSearch<T>(
  connect: (params: WxSearchParams) => WxSearchConnection<T>,
): WxSearchSource<T> {
  const query = signal('');
  const enabled = signal(false);

  // asReadonly(): your function can only READ these signals; writing them is the combobox's job.
  const connection = connect({ query: query.asReadonly(), enabled: enabled.asReadonly() });

  return {
    query,
    enabled,
    options: computed(() => {
      // Some libraries THROW an exception when reading the value if the request failed
      // (Angular's resource()/httpResource do). If we do not catch it, it breaks this
      // computed and the panel would never show the error: we treat it as "no options"
      // and the error is shown through `error`.
      try {
        return connection.options() ?? [];
      } catch {
        return [];
      }
    }),
    loading: computed(() => connection.loading()),
    error: computed(() => connection.error?.() ?? null),
  };
}

/** Tells an `options` array (the component filters) from wxSearch (the server filters). */
export function isSearchSource<T>(
  options: readonly T[] | WxSearchSource<T>,
): options is WxSearchSource<T> {
  return !Array.isArray(options);
}
