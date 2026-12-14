import { InjectionToken, type Provider } from '@angular/core';

/**
 * What the API needs from authentication, without knowing which provider is behind it.
 * `@wernyx/auth` implements it (`WxAuthSession`), but any other integration works:
 *
 *   provideApiCredentials(() => inject(WxAuthSession))
 *
 * Without registered credentials, requests go out without `Authorization`.
 */
export interface ApiCredentials {
  /**
   * Token for `Authorization: Bearer`, or null if there is no session. With `forceRefresh` the previous
   * token was rejected (401) and a new one must be requested even if the stored one has not expired.
   */
  accessToken(options: { readonly forceRefresh: boolean }): Promise<string | null>;
  /**
   * The API rejected `token` even after refreshing it. The implementation only ends the session if that
   * token is still the current session's: a late 401 from a previous user does not affect the new one.
   */
  unauthorized(token: string): void;
}

export const API_CREDENTIALS = new InjectionToken<ApiCredentials>('@wernyx/api: credentials');

/** `factory` runs in an injection context. */
export function provideApiCredentials(factory: () => ApiCredentials): Provider {
  return { provide: API_CREDENTIALS, useFactory: factory };
}
