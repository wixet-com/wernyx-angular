import type { NavigationError } from '@angular/router';

/** Messages of a failed `import()` in Chromium, Firefox and Safari. */
const STALE_BUILD = [
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i,
  /ChunkLoadError/i,
];

const RELOADED_AT = 'wx-stale-build-reload';
/** A second failure within this window is not a stale build: reloading again would loop. */
const RELOAD_WINDOW_MS = 10_000;

/**
 * Whether an error is a lazy chunk that could not be loaded. After a deployment, a tab that is still
 * open asks for the previous build's files (`products-page-AB12.js`), which no longer exist.
 */
export function isStaleBuildError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return STALE_BUILD.some((pattern) => pattern.test(message));
}

export interface StaleBuildReloadOptions {
  /** Full navigation to the URL; replaceable in tests. Defaults to `location.assign`. */
  readonly reload?: (url: string) => void;
  /** Storage that remembers the last reload, to avoid a loop. Defaults to `sessionStorage`. */
  readonly storage?: () => Storage;
  /** Clock (for tests). */
  readonly now?: () => number;
}

/**
 * Router navigation error handler: when a page's chunk is missing because a new version was deployed,
 * it loads that page again from the server (a full navigation), so the user gets the new build
 * instead of a broken screen. It reloads at most once every 10 s; if it fails again, or the storage is
 * not available, the error stays as it is.
 *
 *   provideRouter(routes, withNavigationErrorHandler(reloadOnStaleBuild()))
 *
 * It needs the server to answer `404` for a missing `.js` file instead of the SPA's `index.html` (see
 * docs/deployment.md).
 */
export function reloadOnStaleBuild(
  options: StaleBuildReloadOptions = {},
): (error: NavigationError) => void {
  const reload = options.reload ?? ((url: string) => location.assign(url));
  const storage = options.storage ?? (() => sessionStorage);
  const now = options.now ?? Date.now;
  return (navigation) => {
    if (!isStaleBuildError(navigation.error)) return;
    try {
      const store = storage();
      const last = Number(store.getItem(RELOADED_AT));
      if (Number.isFinite(last) && now() - last < RELOAD_WINDOW_MS) return;
      store.setItem(RELOADED_AT, String(now()));
    } catch {
      return;
    }
    reload(navigation.url);
  };
}
