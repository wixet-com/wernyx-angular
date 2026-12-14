# Sign-in: `@wernyx/auth`

`@wernyx/auth` separates the app's session (`WxAuthSession`) from the provider that opens it (an `AuthAdapter`). Changing provider means changing the adapter; screens, guards and the API client stay the same. The reasons for the token model are in [decision 0002](decisions/0002-session-cookie-and-in-memory-jwt.md).

```ts
providers: [
  provideWxAuthSession(() => ({
    adapter: betterAuthAdapter({ baseURL: `${location.origin}/auth` }),
    onIdentityChange: injectApiCacheReset(),
  })),
  provideAuthNavigation({ homePath: '/products' }),
  provideApiCredentials(() => inject(WxAuthSession)), // @wernyx/api asks here for the token
  provideWxAuth(() => inject(WxAuthSession)), // <wx-sign-in> from @wernyx/ui
];
```

## `WxAuthSession`

- Signals: `ready` (whether there is a session is known and the cache is clean), `user`, `pending`, `capabilities` (`signUp`, `passwordReset`) and `passwordPolicy`.
- Steps: `signIn`, `signUp`, `confirmSignUp`, `respond` (MFA or new password), `forgotPassword`, `resetPassword`, `signOut`. None of them throws: they return `{ ok: true, step }` or `{ ok: false, error: { code, message } }`. What the provider does not support answers `unsupported_step`.
- `signOut()` only treats the session as closed if the provider closed it; otherwise the user stays and the app reports it.
- `accessToken()` returns a valid token for the API: it keeps it in memory and renews it 30 s before it expires (`refreshMarginMs`); concurrent requests share a single renewal.
- `unauthorized(token)` (called by the interceptor after a `401` the retry does not fix) only checks the session again if the token belonged to the current identity.

When the identity changes, `WxAuthSession` invalidates pending work, sets `ready` to false, waits for `onIdentityChange` (clearing the cache) and then publishes the user. Nobody sees the previous user's data.

### Several tabs

The provider's session (a cookie) is shared by every tab, but each tab has its own `WxAuthSession`, token and cache. Two mechanisms keep them in step:

- **Messages between tabs.** After publishing another identity, `WxAuthSession` posts it on a `BroadcastChannel` (`crossTab`, `wx-auth` by default; `false` turns it off). The other tabs check the session at once: signing out in one tab signs out the rest, and signing in as someone else switches them, clearing their cache first. Apps on the same origin with different sessions need different names.
- **The token's owner.** If the adapter fills `AccessToken.subject` (the Better Auth one reads the JWT `sub`) and it is not the current user, the token is not used: the session is checked again and the identity changes first. This also covers tabs that missed the message (a browser without `BroadcastChannel`, a tab that was asleep). If the provider's `sub` turns out not to be the user id, the check turns itself off with a console warning.

A tab that missed both still holds its previous token until it expires (15 minutes in the reference configuration, decision 0002): the API accepts it, so it shows that user's data, never another's.

## Routes

```ts
{ path: 'login', canMatch: [guestGuard('/products')], loadComponent: … },
{ path: '', canMatch: [authGuard()], loadComponent: …, children: [...] },
```

- `authGuard(loginPath)`: waits for `ready`; without a session, it goes to sign-in with `returnUrl`.
- `guestGuard(homePath)`: with a session, the sign-in screen goes to the home page.
- `provideAuthNavigation()`: when the session changes without navigating (sign out, expiry, sign in from the form), it goes to sign-in or back to `returnUrl`. `safeReturnUrl` only accepts internal paths.

Guards decide what is shown; the API protects the data.

## Better Auth (`@wernyx/auth/better-auth`)

```ts
betterAuthAdapter({
  baseURL: `${location.origin}/auth`, // where Better Auth's /api/auth is served
  passwordPolicy: { min: 8, max: 128 }, // the server's (it cannot be queried)
  signUp: true,
  signUpName: (email) => email.split('@')[0],
});
```

- Session in Better Auth's HttpOnly cookie; the app sees no secrets.
- API token from the `jwt` plugin (`/token`): EdDSA/Ed25519, Better Auth's default algorithm and wx-api's `better-auth-jwt` preset. It carries `name` and `email`, which wx-api uses to create the user on first access.
- Password recovery disabled (`passwordReset: false`) until the server sends emails.
- Translated errors: credentials (`invalid_credentials`), attempt limit (`rate_limited`, with `retryAfter`), sign-up rejected (`sign_up_failed`), origin not allowed or offline (`auth_unavailable`).

The Better Auth server must include the app's origin in `trustedOrigins` (or be served on the same origin). In development the proxy handles it: see the reference frontend's [development guide](https://github.com/wixet-com/wernyx-starter/blob/main/reference/frontend/docs/development.md#trusted-origins).

## Another provider

Implement `AuthAdapter` (`projects/auth/src/lib/adapter.ts`): `session`, `accessToken`, `signIn`, `signUp`, `signOut` and, if supported, `confirmSignUp`, `respond`, `forgotPassword` and `resetPassword`. Rules:

- Do not throw: turn failures into `authFailure(code, message)` with the codes `<wx-sign-in>` understands.
- `accessToken` returns `{ token, expiresAt }`, or `null` without a session; `jwtExpiry(token)` reads `exp` without verifying the signature (verification belongs to the API). If the session is shared between tabs, also return `subject` (`jwtSubject(token)`) when it equals `AuthUser.id`.
- Put it in a secondary entry point (`projects/auth/<provider>/`) so its SDK does not reach apps that do not use it, with its dependency as an optional `peerDependency`.
- Test it with a fake `fetch`, like `better-auth/better-auth.spec.ts`.
