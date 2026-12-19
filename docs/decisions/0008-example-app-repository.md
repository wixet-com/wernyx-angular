# 0008 — The example app in its own repository, on the built packages

- **Status:** accepted; the example's repository is superseded by [Wernyx decision 0019](https://github.com/wixet-com/wernyx/blob/main/crates/wernyx/docs/decisions/0019-libraries-in-one-workspace-applications-in-the-starter.md): the reference app is wernyx-starter's reference frontend (`reference/frontend`), and the `reference` CI job checks it. Paths `apps/example/…` in earlier records now refer to `reference/frontend/…` in wernyx-starter
- **Package installation:** Since 0.1.0, the reference frontend installs published packages from npm. The library CI uses tarballs in a disposable checkout to verify unreleased changes. See the [development guide](../development.md).
- **Date:** 2026-12-09
- **Affected:** the repository layout (`apps/example`, `e2e/`, `scripts/api-*.mjs` move to wx-angular-example), the scripts and CI of both repositories, [development guide](../development.md), [new app guide](../new-app.md)

## Context

wx-angular held the four libraries and the reference app (`apps/example`) in one Angular workspace. The app imported the libraries from their sources through `paths` in `tsconfig.json`, and Tailwind read the sources of `@wernyx/ui` (`@source '../../../projects/ui'`).

That made a library change show up at once, but the example was not using the libraries the way an app does. It saw files that are not in a package, did not resolve peer dependencies or secondary entry points through `package.json`, and was bundled from individual source modules instead of the published FESM files. Nothing checked what an app actually installs.

The backend already works the other way: wx-api is a library and wx-api-example is a separate repository that depends on it by path (`path = "../wx-api"`).

## Decision

1. **The example is a repository of its own, wx-angular-example**, next to wx-angular, as wx-api-example is next to wx-api. It takes `apps/example` (moved to its root), `e2e/`, `playwright.config.ts` and the `api:pull`, `api:check` and `api:coverage` scripts, with their history (`git filter-repo`). It has its own `AGENTS.md`, started from the template in [new-app.md](../new-app.md), and no changelog: it is an app, not a versioned package. Paths `apps/example/…` in earlier records now refer to the same files in wx-angular-example.
2. **It installs the built packages**: `"@wernyx/ui": "file:../wx-angular/dist/ui"` and so on, with `dependenciesMeta.*.injected`. pnpm then copies each package instead of linking it, so its Angular peers resolve to the app's `node_modules` and there is one Angular. `pnpm libs` in the example builds the libraries and installs them again. Reinstalling picks up a new build, and the lockfile does not change between builds.
3. **wx-angular checks the example on every change.** Its `example` CI job checks out wx-angular-example, builds the libraries and runs the example's types, generated client, API coverage, tests and build against them. The end-to-end suite, which builds wx-api-example in Rust, runs in the example's own CI, which builds wx-angular from `main` (or `WX_ANGULAR_REF`).

## Rejected alternatives

| Alternative                                         | Why not                                                                                                                                                                     |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keep the example in this workspace                  | The example does not consume what an app consumes (sources instead of packages), and the libraries' scripts and dependencies mix with the app's (orval, Playwright, Sentry) |
| Separate repository with `paths` to `../wx-angular` | The library sources would resolve `@angular/core` from wx-angular's `node_modules`: two Angulars, broken dependency injection; and still not the packages                   |
| `link:` to `dist/`                                  | Same second Angular through the symlink's real path, unless every tool (Angular, Vitest, TypeScript) is set to preserve symlinks                                            |
| Tarballs (`pnpm pack`)                              | Each build changes the tarball's integrity in the lockfile; every library rebuild would be a lockfile change in the app                                                     |
| Publish to a registry now                           | Needs versioning and a release process for every change while the libraries are `0.x` and change together with the example; it remains the next step                        |

## Consequences

- A change that needs the libraries and the example to change together is two changes, one per repository, as with wx-api and wx-api-example. Until the example is adapted, wx-angular's `example` job fails.
- Working on both at once needs a rebuild and `pnpm install` in the example after each library change (`pnpm libs`, or `ng build <library> --watch` plus `pnpm install`).
- The example now shows what an app gets from the packages. The first difference it showed: the main entry point of `@wernyx/ui` is one FESM file, and the bundler does not split a file between chunks. Once eagerly loaded code imports from it, every component the app uses from it, including those only lazy routes need, goes into the initial bundle. The example's initial bundle went from 646 kB (sources) to 840 kB (packages), above its 700 kB warning budget. That is a property of the package, to be dealt with in `@wernyx/ui` (for example with more secondary entry points), not hidden in the example.
