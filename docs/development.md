# Developing the libraries

The libraries are developed with their own tests and Storybook; none of them needs an API or a sign-in provider to be tested. The app that runs them against the real wx-api-example and Better Auth, with its end-to-end suite, is [wx-angular-example](../../wx-angular-example), in its own repository next to this one.

## In this repository

```sh
pnpm storybook                       # component catalogue of @wixet/ui on http://localhost:6006
pnpm exec ng test ui --watch=false   # one library's tests (ui, auth, api, monitoring); pnpm test runs all
pnpm typecheck                       # specs and Storybook, with the strict settings of the libraries
pnpm build:libs                      # the four packages into dist/
pnpm test:pack                       # what the packages ship (chart entry point, generators, license)
pnpm check                           # all of the above, plus format and authorship
```

Specs and Storybook import the libraries from their sources (`paths` in `tsconfig.json`). An app never does: it installs what `pnpm build:libs` produces, which is what `pnpm test:pack` and the `example` CI job check.

## With wx-angular-example

A library change that the example should show, or that changes what an app writes, is tried in the example before it is done:

```sh
# in wx-angular-example
pnpm libs        # pnpm build:libs here, then pnpm install there, which copies the new build
pnpm check       # the example's types, tests and build against it
pnpm e2e         # if the change touches sign-in, forms, listings or API errors (its docs/development.md)
```

The example installs the libraries as copies (`dependenciesMeta.*.injected`), so they use its Angular and not a second one; the copy does not follow the sources, hence `pnpm libs`. While working on both at once, `pnpm exec ng build ui --watch` here and `pnpm install` there after each rebuild.

If the example must change too (a renamed function, a new text key), that is a second change in its repository, made against this one's build. The `example` job of this repository's CI (`.github/workflows/ci.yml`) checks out wx-angular-example's `main` (or `WX_ANGULAR_EXAMPLE_REF`), builds these libraries and runs the example's types, generated client, API coverage, tests and build against them; it fails on a change that breaks the example until the example is adapted.

## Generators

`wixet-api-lists` and `wixet-api-forms` (`projects/api/bin/`) are tested with `node --test` (`pnpm test:pack`) against small contracts in their tests. Against a real contract, regenerate the example's client with the new build: `pnpm libs && pnpm api:check` in wx-angular-example.
