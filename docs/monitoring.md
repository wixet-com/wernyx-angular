# Error monitoring: `@wernyx/monitoring`

Errors in users' browsers go to an error monitoring service through an `ErrorReporter`, a port the app connects to its provider. `@wernyx/monitoring` names no provider; the reference frontend's adapter is for Sentry (sentry.io, self-hosted Sentry or GlitchTip) and lives in the app: [`src/app/sentry-reporter.ts`](https://github.com/wixet-com/wernyx-starter/blob/main/reference/frontend/src/app/sentry-reporter.ts). The reasons are in [decision 0007](decisions/0007-error-monitoring.md).

## What is reported

| Source                                                                                | How                                                                                                                   | Tag `error.source` |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Errors nobody handled: Angular's, window errors and unhandled promise rejections      | `provideErrorMonitoring` (an `ErrorHandler` that still logs to the console, and `provideBrowserGlobalErrorListeners`) | `uncaught`         |
| API failures a screen handles (a list that shows "Could not load", a save that fails) | `provideApiErrorReporting` from `@wernyx/api`, after TanStack Query's retries                                         | `reported`         |
| Anything else the app catches but did not expect                                      | `injectErrorReport()(error)`                                                                                          | `reported`         |

`provideApiErrorReporting` reports by default (`isReportableApiFailure`):

- `5xx` responses;
- responses that are not the API's (`unexpected_response`, such as an HTML page from a gateway);
- errors that are not an `ApiError`, which are bugs in the app's code.

It does not report `4xx`, which are the API's expected answers (validation, not found, conflict, session), nor `network_error`, which comes from offline users or cancelled requests. Pass `{ filter }` to change that.

## Setting it up

```ts
// app.config.ts
provideErrorMonitoring(() => {
  const auth = inject(WxAuthSession);
  return {
    // Loaded apart from the initial bundle; reports made meanwhile are queued (up to 20).
    reporter: dsn
      ? import('./sentry-reporter').then(({ sentryReporter }) => sentryReporter({ dsn, release, environment }))
      : null,
    context: apiErrorContext, // from @wernyx/api
    user: () => auth.user()?.id ?? null,
  };
}),
provideApiErrorReporting(() => injectErrorReport()),
```

- `reporter: null` reports nothing; errors are still logged to the console. Use it in development.
- `ignore: (error) => boolean` leaves out errors you never want to see.
- `context` adds tags and a group. `apiErrorContext` gives an `ApiError`:
  - its tags `api.code`, `api.status` and `api.request_id` (the `x-request-id`, which finds the request in wx-api's logs);
  - a group by code and status. Every `ApiError` is thrown from the interceptor and has the same stack trace, so without a group they would all be one issue.
- `user` is read in a reactive context: signing in, out or as someone else updates it. Give an opaque id only, never an email or a name.

A new app copies the reference frontend's `src/app/sentry-reporter.ts` as is (with its spec) and adds the SDK: `pnpm add @sentry/browser`. Updating the SDK is the app's decision; the reference's end-to-end suite and the spec say whether the adapter still sends the same thing.

### When the app does not start

A start-up failure leaves a blank page, so it must be reported too. Angular gives some of those errors to the `ErrorHandler` before rejecting (a root component that cannot be created), and `provideErrorMonitoring` reports them. Others happen before the `ErrorHandler` exists (a provider that throws while the injector is created, for example in a browser without an API the app needs). Only the `catch` of `bootstrapApplication` sees those:

```ts
// main.ts
bootstrapApplication(App, appConfig).catch((error: unknown) => {
  console.error(error);
  if (!isErrorCaptured(error)) void reportBootstrapFailure(error); // ./app/monitoring.ts
});
```

`isErrorCaptured` (from `@wernyx/monitoring`) says whether the `ErrorHandler` already received the error, so it is not reported twice. `reportBootstrapFailure` loads the adapter and sends the error with the tag `error.phase: bootstrap`. A build whose JavaScript the browser cannot even parse reports nothing: that is prevented with the build's browser targets, not with monitoring.

### With the API's own errors

The reference backend also sends its `500`s and panics to Sentry, with the same `api.request_id` tag (see "Errors to Sentry" in [its operations guide](https://github.com/wixet-com/wernyx-starter/blob/main/reference/backend/docs/operations.md#errors-to-sentry)). Searching `api.request_id:<id>` finds the browser's report and the API's issue for one request, even in different Sentry projects.

### In the reference app

The reference frontend's `src/app/monitoring.ts` reads three build-time constants. Without a DSN nothing is reported and the Sentry chunk (about 30 kB compressed) is never downloaded:

```sh
pnpm exec ng build \
  --define WX_SENTRY_DSN="'https://<key>@<org>.ingest.sentry.io/<project>'" \
  --define WX_RELEASE="'$(git rev-parse --short HEAD)'" \
  --define WX_ENVIRONMENT="'production'"
```

The DSN is public: it only allows sending events to that project. The environment defaults to `development` or `production` according to the build.

## Personal data

The reference app's Sentry adapter:

- turns off the SDK's own data collection (`dataCollection`): user info, cookies, request headers, bodies and query parameters;
- sends the user as `{ id }` only, and of the request headers only the `User-Agent` (the browser and the OS);
- removes query strings and fragments (`withoutQuery` from `@wernyx/monitoring`) from the page URL and from navigation and request breadcrumbs. The app keeps searches and filters there, such as `/users?f.last_name=…`;
- drops console breadcrumbs and Sentry's global handlers (the `ErrorHandler` already reports those errors).

The error's own message is sent as is. Do not put personal data in the messages of the errors you throw. An `ApiError`'s message is the server's generic text; its field issues are not sent.

The reference frontend's end-to-end suite checks this against the real SDK, with a stand-in for Sentry's ingest (`e2e/sentry-sink.ts`). An uncaught error must arrive with an opaque user and without the search typed in the URL, and a `5xx` shown on screen must arrive with its request id.

## Source maps and releases

The reference app's production build writes **hidden** source maps: `.map` files that the JavaScript does not point to. Upload them with the release the build was given, then do not publish them:

```sh
npx @sentry/cli sourcemaps inject dist/example/browser
npx @sentry/cli sourcemaps upload --release "$RELEASE" dist/example/browser
find dist/example/browser -name '*.map' -delete
```

`inject` adds a debug id to each file, so do it before computing anything from their contents (checksums, uploads to a CDN).

## Content Security Policy and ad blockers

The SDK posts to the DSN's host, so `connect-src` must allow it (for example `https://*.ingest.sentry.io`), see [deployment.md](deployment.md#3-security-headers). Ad blockers also often drop requests to Sentry.

Both are avoided with a **tunnel**: `sentryReporter({ dsn, tunnel: '/monitoring' })` posts to the app's own origin, and the reverse proxy forwards that path to Sentry's ingest for your project only.

## Another provider

Replace `sentry-reporter.ts` with an `ErrorReporter` for the new provider (`capture(report)`, `setUser(id)`) and change the `import()` in `monitoring.ts`; nothing else in the app or the libraries changes. Keep the same privacy rules: the provider's own collection off, the user as an id, `withoutQuery` on every URL and no console messages. `report.tags`, `report.group` and `report.source` are what the core gives every adapter. Point the E2E stand-in at the new provider's ingest format, or the monitoring tests will fail.
