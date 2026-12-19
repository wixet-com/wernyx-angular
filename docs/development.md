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

The reference frontend normally uses the npm versions pinned in its lockfile. To test a local build, pack the libraries and install the tarballs in a disposable copy of wernyx-starter:

```sh
# From the wernyx-angular checkout
pnpm build:libs
packages=$(mktemp -d)
npm pack --pack-destination "$packages" ./dist/ui ./dist/api ./dist/auth ./dist/monitoring

# From the disposable wernyx-starter checkout
pnpm --dir reference/frontend add "$packages"/*.tgz
pnpm --dir reference/frontend check
./dev reference verify   # for changes to sign-in, forms, listings or API errors
```

The `reference` CI job installs built tarballs in the same way. It uses wernyx-starter's `main` by default, or the branch or tag in `WERNYX_STARTER_REF`. If a library change requires app changes too, release the new library version and update the reference frontend's manifest and lockfile in wernyx-starter.

## Release to npm

1. Set the same new stable version in the root `package.json` and the four manifests under `projects/` for `api`, `auth`, `monitoring` and `ui`.
2. Move the release notes from **Unreleased** to a heading for that version in `CHANGELOG.md` and run `pnpm check`.
3. Push the release commit to `main`. Once the library and reference frontend checks pass, the `publish` job builds and verifies the packages and publishes the missing versions to npm. Pushes that keep the published version skip publication. If a release is interrupted, rerun the workflow to publish any versions still missing.

### One-time npm configuration

In the npm settings for each of the four packages, add a GitHub Actions **Trusted Publisher**. Use `wixet-com` as the organization, `wernyx-angular` as the repository and `ci.yml` as the workflow filename. Leave the environment empty and enable **npm publish**. Confirm the configuration with your npm account's 2FA. The workflow uses OpenID Connect to authenticate. [npm Trusted Publishing guide](https://docs.npmjs.com/trusted-publishers/)

After releasing, update the exact versions and lockfiles in wernyx-starter when it is ready to consume the changes. pnpm's default release-age policy may defer an install until the release is 24 hours old.

## Generators

`wx-api-lists` and `wx-api-forms` (`projects/api/bin/`) are tested with `node --test` (`pnpm test:pack`) against small contracts in their tests. Against a real contract, install the built tarballs as above, then run `pnpm --dir reference/frontend api:check` in wernyx-starter.
