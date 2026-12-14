import {
  effect,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  untracked,
  type EnvironmentProviders,
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router, type CanMatchFn, type UrlTree } from '@angular/router';
import { filter, map, take, type Observable } from 'rxjs';
import { WxAuthSession } from './auth';

/**
 * Routes that require a session. Waits to know whether there is one and, if not, goes to `loginPath`
 * with the requested route in `returnUrl`. It only decides which screen is shown: the API protects the data.
 *
 *   { path: '', canMatch: [authGuard()], loadChildren: … }
 */
export function authGuard(loginPath = '/login'): CanMatchFn {
  return (_route, segments) => {
    const router = inject(Router);
    const returnUrl = `/${segments.map((segment) => segment.path).join('/')}`;
    return whenReady((signedIn) =>
      signedIn
        ? true
        : router.createUrlTree(
            [loginPath],
            returnUrl === '/' ? {} : { queryParams: { returnUrl } },
          ),
    );
  };
}

/** Routes only for users who have not signed in (the sign-in screen). With a session, goes to `homePath`. */
export function guestGuard(homePath = '/'): CanMatchFn {
  return () => {
    const router = inject(Router);
    return whenReady((signedIn) => (signedIn ? router.parseUrl(homePath) : true));
  };
}

/** `returnUrl` only if it is an internal route (prevents open redirects to another site). */
export function safeReturnUrl(value: string | null | undefined, fallback = '/'): string {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')
    ? value
    : fallback;
}

export interface AuthNavigationOptions {
  /** Sign-in screen. Defaults to `/login`. */
  readonly loginPath?: string;
  /** Where to go after signing in if there is no `returnUrl`. Defaults to `/`. */
  readonly homePath?: string;
}

/**
 * Follows identity changes that are not navigations: on sign-out (or session expiry) it goes to the
 * sign-in screen with the current route in `returnUrl`; on sign-in from that screen, to `returnUrl` or home.
 * Guards decide when navigating; this, when the session changes with the screen already rendered.
 *
 *   providers: [provideWxAuthSession(…), provideRouter(routes), provideAuthNavigation()]
 */
export function provideAuthNavigation(options: AuthNavigationOptions = {}): EnvironmentProviders {
  const loginPath = options.loginPath ?? '/login';
  const homePath = options.homePath ?? '/';
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      const auth = inject(WxAuthSession);
      const router = inject(Router);
      // undefined: the user is not known yet (the first response is not a change).
      let previous: string | null | undefined;
      effect(() => {
        if (!auth.ready()) return;
        const current = auth.user()?.id ?? null;
        const before = previous;
        previous = current;
        if (before === undefined || before === current) return;
        untracked(() => {
          const url = router.parseUrl(router.url);
          const path = `/${url.root.children['primary']?.segments.map((segment) => segment.path).join('/') ?? ''}`;
          const onLogin = path === loginPath;
          if (current === null && !onLogin) {
            const queryParams = path === '/' ? {} : { returnUrl: router.url };
            void router.navigate([loginPath], { queryParams });
          } else if (current !== null && onLogin) {
            void router.navigateByUrl(safeReturnUrl(url.queryParamMap.get('returnUrl'), homePath));
          }
        });
      });
    }),
  ]);
}

function whenReady(
  decide: (signedIn: boolean) => boolean | UrlTree,
): Observable<boolean | UrlTree> {
  const auth = inject(WxAuthSession);
  return toObservable(auth.ready).pipe(
    filter(Boolean),
    take(1),
    map(() => decide(auth.user() !== null)),
  );
}
