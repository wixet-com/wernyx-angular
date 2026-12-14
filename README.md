<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)"
            srcset="https://raw.githubusercontent.com/wixet-com/wernyx/main/assets/icon-dark.svg">
    <source media="(prefers-color-scheme: light)"
            srcset="https://raw.githubusercontent.com/wixet-com/wernyx/main/assets/icon-light.svg">
    <img alt="Wernyx"
         src="https://raw.githubusercontent.com/wixet-com/wernyx/main/assets/icon-light.svg"
         width="120">
  </picture>
</p>

<h1 align="center">wernyx-angular</h1>

Base for Angular frontends on top of APIs built with [wx-api](https://github.com/wixet-com/wernyx), part of [Wernyx](https://github.com/wixet-com/wernyx). It is to the frontend what wx-api is to the backend: four reusable libraries. The reference app that uses them, against a reference backend on wx-api, lives in [wernyx-starter](https://github.com/wixet-com/wernyx-starter) (`reference/frontend`).

| Project               | Package                                  | What it is                                                                                                                                                                                                                |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `projects/ui`         | `@wernyx/ui` (+ `/data-table`, `/chart`) | Design system: Angular components with Tailwind 4, `--ui-*` tokens, light/dark themes, typed i18n and icons. Knows nothing about APIs or sign-in providers.                                                               |
| `projects/api`        | `@wernyx/api`                            | What every wx-api API has in common: interceptor (base URL, token, `ApiError`), TanStack Query, cursor listing contract, the contract's body rules and server errors in Signal Forms, and error texts.                    |
| `projects/auth`       | `@wernyx/auth` (+ `/better-auth`)        | Provider-independent session (`WxAuthSession`), guards and navigation. The Better Auth adapter is a separate entry point.                                                                                                 |
| `projects/monitoring` | `@wernyx/monitoring`                     | Error monitoring behind a port: uncaught errors, API failures the screens handle, an opaque user and the API's request id. It names no provider: the Sentry adapter is part of each app (the reference frontend has one). |

```
wx-api OpenAPI ──orval──▶ injectListProducts and models
                ──wx-api-lists──▶ what each listing accepts (sort, limit, filters)
                ──wx-api-forms──▶ basic rules of each request body (required, length, range)
                                   │
@wernyx/api  ── interceptor: /api → baseUrl + Bearer + ApiError, TanStack Query, listContract, serverErrors
@wernyx/auth ── WxAuthSession (Better Auth adapter) ── gives the token to @wernyx/api and clears the cache when the user changes
@wernyx/ui   ── components; <wx-sign-in> talks to the session through a port (provideWxAuth)
@wernyx/monitoring ── uncaught errors and API 5xx (provideApiErrorReporting) → the app's reporter (Sentry in the reference frontend), with the request id and an opaque user
```

## Getting started

Requirements: Node 22.22.3+ or 24.15+, and pnpm 11. Apps that use the libraries need Angular 22.2 or later.

```sh
pnpm install
pnpm hooks          # once after cloning: enables the commit-msg hook (CONTRIBUTING.md)
pnpm storybook      # component catalogue
pnpm check          # format, types, tests, builds, packaging, Storybook and authorship
```

| Script                              | What it does                                                                                                                                                    |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm build:libs`                   | Builds the four libraries into `dist/`.                                                                                                                         |
| `pnpm test` / `pnpm typecheck`      | Vitest for each library / `tsc` for specs and Storybook.                                                                                                        |
| `pnpm format` / `pnpm format:check` | Formats the repository with Prettier / fails if a file is not formatted (part of `pnpm check`). Build output and the lockfile are left out (`.prettierignore`). |
| `pnpm authorship`                   | Checks the authorship policy on every commit of the branch.                                                                                                     |

## Documentation

- [Creating an app from this base](docs/new-app.md)
- [Data: orval, `@wernyx/api` and TanStack Query](docs/api.md)
- [Sign-in: `@wernyx/auth` and adapters](docs/auth.md)
- [Developing the libraries](docs/development.md)
- [Error monitoring: `@wernyx/monitoring` and Sentry](docs/monitoring.md)
- [Deploying an app: one origin, caching and security headers](docs/deployment.md)
- [Modern stack criteria](docs/ai/modern-stack.md)
- [Decision log](docs/decisions/README.md)
- UI: [components](projects/ui/docs/ui-components.md), [design system](projects/ui/docs/design-system.md), [i18n](projects/ui/docs/i18n.md), [data in tables](projects/ui/docs/data-access.md), [testing](projects/ui/docs/testing.md)
- [Contributing](CONTRIBUTING.md): language, authorship and checks before sending a change.

## Using it in another app

Until they are published, an app installs them from a checkout. Clone this repository as `wx-angular` next to the app (`git clone https://github.com/wixet-com/wernyx-angular.git wx-angular`) and build it with `pnpm build:libs`, then install `"@wernyx/ui": "file:../wx-angular/dist/ui"` and so on, injected so they use the app's Angular ([docs/new-app.md](docs/new-app.md)). Applications created with wernyx-starter's `new-app` already do it, from the checkout in `.wixet/wx-angular`, and this repository's CI checks wernyx-starter's reference frontend against every change ([decision 0008](docs/decisions/0008-example-app-repository.md)).

## Status

Version 0.1.0, unpublished. See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE). Each library ships a copy of it in its package.
