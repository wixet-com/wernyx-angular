# 0007 — Error monitoring behind a port; the app brings the provider

- **Status:** accepted
- **Date:** 2026-12-07
- **Affected:** new library `@wernyx/monitoring`, `@wernyx/api` (`apiErrorContext`, `provideApiErrorReporting`, `isReportableApiFailure`), `apps/example` (`monitoring.ts`, `sentry-reporter.ts`, hidden source maps), the E2E suite, [monitoring guide](../monitoring.md), [deployment guide](../deployment.md)

## Context

An error in a user's browser was invisible: Angular logs it to that browser's console and nothing else. wx-api already logs each request with a `request_id` (returned as `x-request-id`) and can export OpenTelemetry traces, but a failure that only happens in the frontend (an exception in a component, a broken chunk, a `5xx` a screen turns into a friendly message) left no trace anywhere.

## Decision

1. **A fourth library, `@wernyx/monitoring`, with a port and no provider.** It holds what does not depend on the provider: `ErrorReporter`, `provideErrorMonitoring`, `injectErrorReport` and `withoutQuery`. It does not depend on any provider SDK, on `@wernyx/api` or on `@wernyx/auth`; the app wires them together.
2. **The adapter belongs to the app.** The example's is `apps/example/src/app/sentry-reporter.ts`, on `@sentry/browser` (sentry.io, self-hosted Sentry or GlitchTip), and a new app copies it. The provider may change, its SDK breaks its API between majors (Sentry 11 removed `sendDefaultPii` and the `Integration` type), and the adapter is about a hundred lines: in the library it would tie its releases to one vendor's. Not `@sentry/angular`: the library has its own `ErrorHandler`, and `@sentry/angular` pins the Angular major (`<= 22.x`), which would block upgrades.
3. **What is reported:**
   - errors nobody handled: an `ErrorHandler` that keeps Angular's console log, plus `provideBrowserGlobalErrorListeners` for window errors and unhandled rejections;
   - start-up failures that happen before the `ErrorHandler` exists, from the `catch` of `bootstrapApplication` (`isErrorCaptured` avoids reporting twice the ones it did receive);
   - API failures a screen handles, through `provideApiErrorReporting` in `@wernyx/api` (TanStack Query cache events, after retries). By default `5xx`, `unexpected_response` and non-`ApiError` errors; not `4xx` (the API's expected answers) nor `network_error` (offline users);
   - whatever the app reports with `injectErrorReport()`.
4. **Context without personal data.** `apiErrorContext` adds the code, the status and the `x-request-id` as tags, to find the request in wx-api's logs, and groups API errors by code and status (they all share the interceptor's stack trace). The user is an opaque id (the provider's `sub`), never an email or a name. The example's Sentry adapter turns off the SDK's data collection (`dataCollection`: user info, cookies, headers, bodies, query parameters), drops console breadcrumbs and removes query strings from every URL (`withoutQuery`, in the core so every adapter applies the same rule), because the app keeps filters there.
5. **The SDK is loaded apart.** The reporter may be a promise (`import('./sentry-reporter')`); reports made before it resolves are queued, up to 20. Without a DSN the example does not download it.
6. **The example's DSN is a build-time constant** (`ng build --define WX_SENTRY_DSN=…`), and the production build writes hidden source maps for upload.
7. **The E2E suite checks what leaves the browser** with a stand-in for Sentry's ingest: an uncaught error arrives with an opaque user and no query strings, and a `5xx` the screen shows arrives with its request id.

## Rejected alternatives

| Alternative                                                                              | Why not                                                                                                                                          |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Call Sentry directly from the app, without a port                                        | Every app would repeat the handler, the queue and the API context, and changing provider would mean touching every call site instead of one file |
| The Sentry adapter in the library (`@wernyx/monitoring/sentry`, SDK as an optional peer) | Ties the library's releases to one vendor's SDK and its breaking majors; the app is where the provider is chosen                                 |
| The adapter as its own package (`@wernyx/monitoring-sentry`)                             | One more package to version and publish for about a hundred lines; still tied to the SDK's majors                                                |
| Put the port in `@wernyx/ui`                                                             | It is not a UI concern, and `@sentry/browser` would become a peer of the component library                                                       |
| `@sentry/angular`                                                                        | Its `ErrorHandler` and tracing are not needed here, and its Angular peer range would block upgrades                                              |
| OpenTelemetry in the browser, to the same collector as wx-api                            | Heavier SDK, browser error support still maturing, and no issue grouping or alerts by itself                                                     |
| An own endpoint (`sendBeacon`)                                                           | Needs a backend that stores, groups and shows errors; that is what Sentry or GlitchTip already are                                               |
| Report every `ApiError`                                                                  | `4xx` answers are expected (validation, conflict, not found) and offline users produce `network_error`: noise that hides real failures           |
| Sentry's own global handlers                                                             | They would report each error a second time next to Angular's listeners                                                                           |
| Session replay and browser tracing                                                       | Bundle size and privacy for little gain over the API's own traces; can be added per app                                                          |
| Runtime configuration (`config.json`) for the DSN                                        | One more request at start-up; the release must match the uploaded source maps anyway, which is a build concern                                   |

## Consequences

- An app adds `provideErrorMonitoring` and, to see API failures the screens handle, `provideApiErrorReporting(() => injectErrorReport())`.
- A new app copies `sentry-reporter.ts` with its privacy settings; `e2e/monitoring.spec.ts` checks what the example's sends. Changing provider means replacing that file and nothing else.
- Deployments upload the hidden source maps to Sentry and do not publish them; the CSP allows Sentry's ingest host, or the app uses a same-origin `tunnel`.
- A Sentry event's `api.request_id` tag leads to the request in wx-api's logs.
- The libraries are four to publish.
