# 0002 — Session cookie at the provider, short-lived JWT in memory

- **Status:** accepted
- **Date:** 2026-12-06
- **Affected:** `@wernyx/auth`, `@wernyx/auth/better-auth`, `@wernyx/api` (interceptor), [auth guide](../auth.md)

## Context

`wernyx` authenticates every request with a Bearer JWT verified against a JWKS (EdDSA for Better Auth, RS256 for Cognito). The browser must obtain that token somehow, and the earlier Node stack used a same-origin HttpOnly session with no tokens in the browser at all. Better Auth keeps its own session in an HttpOnly cookie and, with the `jwt` plugin, issues short-lived tokens (`/token`, 15 minutes) signed with Ed25519, its default algorithm. RS256 was used at first only because of the AWS API Gateway JWT validator; the final target is Better Auth's default.

## Decision

1. **The session belongs to the provider**, in its HttpOnly cookie. The application never sees passwords after submitting them nor any long-lived secret.
2. **The API token is short-lived and kept in memory only** (`WxAuthSession`): never in `localStorage`, `sessionStorage`, cookies set by the app, or logs. It is renewed 30 seconds before it expires, and concurrent requests share one renewal.
3. **The token is only sent to API URLs** (the `/api` prefix that the generated client uses). Any other request leaves without it.
4. **A `401` triggers one renewal and one retry**; if it still fails, the session is checked again, and only if the token belonged to the current identity.
5. **Better Auth signs with EdDSA/Ed25519**, the `better-auth-jwt` preset of `wernyx`.
6. **The provider sits behind `AuthAdapter`**, so changing provider means writing an adapter, not changing screens, guards or the API client.

## Rejected alternatives

| Alternative                                          | Why not                                                                                                           |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Store the JWT in `localStorage`                      | Any XSS can read it and it survives the tab; nothing requires persistence since the cookie can mint a new one     |
| A BFF that turns the cookie into a token server-side | One more service to deploy for each app; the cookie + short JWT gives a comparable exposure with Better Auth      |
| RS256 tokens                                         | Only needed for the AWS API Gateway validator, which `wernyx` no longer relies on; EdDSA is Better Auth's default |
| Call the provider SDK directly from components       | Ties every screen to one provider                                                                                 |

## Consequences

- An XSS could still request tokens while the page is open; Content Security Policy and Angular's sanitization remain necessary.
- Better Auth must trust the app's origin (`trustedOrigins`) or be served on the same origin; the development proxy rewrites `Origin` and is not a production setup.
- On identity change, pending requests are invalidated and the cache is cleared before the new user is published.
