# Developing the libraries

The libraries are developed with their own tests and Storybook; none of them needs an API or a sign-in provider to be tested. The app that runs them against a real Wernyx backend and Better Auth, with its end-to-end suite, is the reference frontend of [wernyx-starter](https://github.com/wixet-com/wernyx-starter) (`reference/frontend`), cloned next to this repository as `../wernyx-starter`.

## In this repository

```sh
pnpm storybook                       # component catalogue of @wernyx/ui on http://localhost:6006
pnpm exec ng test ui --watch=false   # one library's tests (ui, auth, api, monitoring); pnpm test runs all
pnpm typecheck                       # specs and Storybook, with the strict settings of the libraries
pnpm build:libs                      # the four packages into dist/
pnpm test:pack                       # what the packages ship (chart entry point, generators, license)
pnpm check                           # all of the above, plus format and authorship
```

Specs and Storybook import the libraries from their sources (`paths` in `tsconfig.json`). An app never does: it installs what `pnpm build:libs` produces, which is what `pnpm test:pack` and the `reference` CI job check.

## With wernyx-starter's reference frontend

wernyx-starter takes this repository at the exact commit pinned in its `tooling/dependencies.lock`; `./dev prepare` fetches it into `.wernyx/wernyx-angular`, from this clone when it has that commit (the clone must be `../wernyx-angular` next to wernyx-starter, or its parent folder set in `WX_LIBRARIES_DIR`). A library change that the reference app should show, or that changes what an app writes, is tried there before it is done:

```sh
# here: commit the change (a local commit is enough, no push)
git rev-parse HEAD

# in ../wernyx-starter: pin that commit in tooling/dependencies.lock, then
./dev prepare
cd reference/frontend
pnpm libs        # pnpm build:libs in .wernyx/wernyx-angular, then pnpm install, which copies the new build
pnpm check       # the reference app's types, generated client, API coverage, tests and build against it
cd ../..
./dev reference verify   # if the change touches sign-in, forms, listings or API errors: adds the end-to-end suite
```

The reference app installs the libraries as copies (`dependenciesMeta.*.injected`), so they use its Angular and not a second one; the copy does not follow the sources, hence `pnpm libs`. Work in progress is never picked up: only the pinned commit.

If the reference app must change too (a renamed function, a new text key), that is a second change in wernyx-starter, which also pins the new commit of this repository. The `reference` job of this repository's CI (`.github/workflows/ci.yml`) checks out wernyx-starter's `main` (or `WERNYX_STARTER_REF`), builds these libraries in its `.wernyx/wernyx-angular` and runs the reference frontend's types, generated client, API coverage, tests and build against them; it fails on a change that breaks the reference app until wernyx-starter is adapted.

## Generators

`wx-api-lists` and `wx-api-forms` (`projects/api/bin/`) are tested with `node --test` (`pnpm test:pack`) against small contracts in their tests. Against a real contract, regenerate the reference app's client with the new build: `pnpm libs && pnpm api:check` in wernyx-starter's `reference/frontend`, as above.
