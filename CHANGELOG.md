# Changelog

Changes in `wernyx-angular` by version, in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format. The libraries follow [semantic versioning](https://semver.org/); while they are `0.x`, a minor version may break.

Each breaking entry is marked **(breaking)** and says how to migrate.

## [Unreleased]

## [0.1.1] - 2026-12-19

### Added

- GitHub Actions publishes new Angular releases to npm after the checks on `main` pass, using OpenID Connect.

## [0.1.0]

First npm release of the four libraries. The reasons behind each design are in the [decision log](docs/decisions/README.md).

### Added

- `@wernyx/ui`: design system for dashboards. Angular components on signals and Tailwind 4, `--ui-*` tokens, light and dark themes, WCAG AA, typed i18n in English and Spanish (`WX_EN`, `WX_ES`), icons, forms, dialogs, the data table (`@wernyx/ui/data-table`: client or server mode, filters, sort and cursor pages, with text filters bounded by the contract's `minLength`/`maxLength`) and charts (`@wernyx/ui/chart`, ECharts). The sign-in screen (`<wx-sign-in>`) connects to any session through the `provideWxAuth` port. `reloadOnStaleBuild()` loads the page again when a lazy chunk of a previous deployment no longer exists.
- `@wernyx/api`: what every Wernyx API has in common ([guide](docs/api.md)). `provideWxApi` (HttpClient and TanStack Query) with an interceptor for the base URL, the Bearer token, one retry after `401` and `ApiError`; `listContract`/`listParams` for cursor listings described by the contract; `serverErrors`, `fieldIssueKey`, `fieldIssueText` and `bodyRules` for Signal Forms; `changedValues` for `PATCH` bodies; `apiErrorContext` and `provideApiErrorReporting` for error monitoring; `API_EN`/`API_ES` texts, with each server limit said in the user's language. Its bins generate typed code from the OpenAPI document next to orval's client, with no runtime schemas ([decision 0005](docs/decisions/0005-no-runtime-schemas.md), [decision 0006](docs/decisions/0006-contract-rules-in-the-browser.md)): `wx-api-lists` writes what each listing accepts, and `wx-api-forms` the basic rules of each JSON request body.
- `@wernyx/auth`: provider-independent session `WxAuthSession` ([guide](docs/auth.md)), registered with `provideWxAuthSession`: the API token lives only in memory and is renewed early, the cache is cleared before another identity is published, and tabs stay in step through a `BroadcastChannel` (`crossTab`). `authGuard`, `guestGuard` and `provideAuthNavigation`. The Better Auth adapter (`@wernyx/auth/better-auth`: cookie session and EdDSA JWT from the `jwt` plugin) is a separate entry point.
- `@wernyx/monitoring`: error monitoring behind an `ErrorReporter` port, with no provider SDK ([decision 0007](docs/decisions/0007-error-monitoring.md), [guide](docs/monitoring.md)). `provideErrorMonitoring` reports uncaught errors with tags, an opaque user id and a queue while a lazily loaded reporter arrives; `injectErrorReport` reports handled errors; `withoutQuery` and `isErrorCaptured` help adapters.
- Guides for creating an app ([docs/new-app.md](docs/new-app.md), with an `AGENTS.md` template for apps) and deploying it ([docs/deployment.md](docs/deployment.md): one origin, caching and security headers).
- `pnpm check` (format, types, tests, package contents, builds and Storybook) and continuous integration that also checks wernyx-starter's reference frontend against every change ([decision 0008](docs/decisions/0008-example-app-repository.md)).
- MIT license, shipped in each package. Authorship policy ([CONTRIBUTING.md](CONTRIBUTING.md)) with a `commit-msg` hook (`pnpm hooks`) and `pnpm authorship`.

### Changed

- `@wernyx/ui` uses the official Wernyx identity in both themes and ships the two logo variants. Set the `brand` input on `wx-logo` and `wx-auth-layout` to display an application's brand name.
- **(breaking)** Replace overrides of the former Wixet palette (`--wx-teal-*`, `--wx-sky-*`, `--wx-mint` and `--wx-cloud`) with the corresponding `--ui-*` tokens in the [customization guide](projects/ui/docs/design-system.md#customize-an-application).
