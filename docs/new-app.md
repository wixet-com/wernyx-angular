# Creating an app from this base

The usual way to start an app is `new-app` in [wernyx-starter](https://github.com/wixet-com/wernyx-starter), which creates the backend and the frontend with these libraries already wired. This guide is for adding them to an app by hand. Its model is wernyx-starter's reference frontend (`reference/frontend`), an app that uses these libraries against the reference backend, and the file names below are its own.

## 1. Dependencies

Until the libraries are published, the app installs them from a checkout. Clone this repository as `wernyx-angular` next to the app (`git clone https://github.com/wixet-com/wernyx-angular.git wernyx-angular`) and build it with `pnpm build:libs`. In the app's `package.json`:

```json
"dependencies": {
  "@wernyx/api": "file:../wernyx-angular/dist/api",
  "@wernyx/auth": "file:../wernyx-angular/dist/auth",
  "@wernyx/monitoring": "file:../wernyx-angular/dist/monitoring",
  "@wernyx/ui": "file:../wernyx-angular/dist/ui"
},
"dependenciesMeta": {
  "@wernyx/api": { "injected": true },
  "@wernyx/auth": { "injected": true },
  "@wernyx/monitoring": { "injected": true },
  "@wernyx/ui": { "injected": true }
}
```

`injected` makes pnpm copy each package instead of linking it, so its Angular peers resolve to the app's `node_modules`; a link would load a second Angular from wernyx-angular's and break dependency injection. The copy does not follow the build: after `pnpm build:libs`, run `pnpm install` in the app (the reference app's `pnpm libs` does both). The lockfile does not change between builds.

```sh
pnpm add @tanstack/angular-query-experimental @tanstack/angular-table better-auth lucide echarts @sentry/browser
pnpm add -D orval tailwindcss @tailwindcss/postcss
```

`@wernyx/ui/styles/ui.css` already includes `@source` for its templates.

## 2. Contract and client

Copy `orval.config.ts` and your API's `openapi.json`. `api:generate` runs orval and then `wx-api-lists openapi.json src/api/list-queries.ts` and `wx-api-forms openapi.json src/api/body-rules.ts` (both installed with `@wernyx/api`). Add the `api:pull`, `api:generate`, `api:check` and, if every operation should have a screen, `api:coverage` scripts (see the reference frontend's `package.json` and `scripts/api-*.mjs`). The generated client is versioned, so a review shows what changed in the API.

## 3. Configuration

Copy `app.config.ts` and change only:

- `provideWxApi({ baseUrl })` if the API is not behind `/api` on the same origin.
- The sign-in adapter (`betterAuthAdapter({ baseURL })` or another, see [auth.md](auth.md)).
- The icons you use by name.
- Error monitoring: copy `monitoring.ts`, `sentry-reporter.ts` and their specs, report start-up failures from `main.ts` as the reference app does, and give the build its DSN and release ([monitoring.md](monitoring.md)).

Keep `withNavigationErrorHandler(reloadOnStaleBuild())` in `provideRouter`: after a deployment, a tab left open loads the page again instead of failing on a chunk that no longer exists. To publish the app, follow [deployment.md](deployment.md) (one origin, caching and security headers).

Styles (`styles.css`):

```css
@import 'tailwindcss';
@import '@wernyx/ui/styles/ui.css';
```

And `public/boot.js` plus its `<script>` in `index.html`, to apply the theme and language before Angular starts.

The imports apply the Wernyx identity by default. See
[Customize an application](../projects/ui/docs/design-system.md#customize-an-application) to set
your own colors, radii, logo or sign-in branding.

## 4. Texts

`messages.ts` merges the library's texts, the API's and yours, and registers the type so a misspelled key does not compile:

```ts
export const APP_EN = { ...WX_EN, ...API_EN, orders: { … } };
export const APP_ES: Translation<typeof APP_EN> = { ...WX_ES, ...API_ES, orders: { … } };
declare module '@wernyx/ui' { interface WxRegister { messages: typeof APP_EN } }
```

## 5. Screens

- Sign-in: `<wx-auth-layout>` + `<wx-sign-in>` (see `login.ts`).
- Routes protected with `authGuard()`, sign-in with `guestGuard()` and `provideAuthNavigation()`.
- Listings: `listContract(listXQuery)` + `injectDataTable` + `injectListX(() => listParams(…))` (see `products-page.ts`; `users-page.ts` for searches with a minimum length).
- Forms: Signal Forms + `bodyRules` with the generated rules of the body, and `serverErrors` for whatever the API still rejects (`422` on each field). See `product-drawer.ts`, `user-drawer.ts`.
- Detail pages: the route parameter as an `input` and the matching `injectGetX` (see `product-page.ts`, `user-page.ts`).
- Summaries, nested listings and account deletion: see `account-page.ts`. A listing nested in a detail page, with its own create, edit and delete: see `product-variants.ts`.
- A delete the API refuses while something depends on it (`409 in_use`), offering to delete that first: see `product-removal.ts`.
- After writing, one function that refreshes everything that depends on the change (see `product-cache.ts`).

## 6. Checks

Copy the reference app's tests as a starting point: the listing contract test warns when the API changes, and the drawer tests cover creation, the checks made in the browser (nothing is sent) and `422` errors on each field against a simulated backend (`HttpTestingController`).

Copy `messages.spec.ts` too: it fails when the contract declares an error code without a text in every language. Copy `.prettierrc` and `.prettierignore`, and add `format:check` to the app's checks.

## 7. Rules for agents

wernyx-angular's `AGENTS.md` is not shipped in the packages, so the app needs its own. Start from this one, fill in the brackets and add the app's own rules; `CLAUDE.md` only needs `@AGENTS.md`.

```markdown
# [App] guidelines

[App] is an Angular frontend built on wernyx-angular (`@wernyx/ui`, `@wernyx/api`, `@wernyx/auth`, `@wernyx/monitoring`) for [API], a Wernyx API. Everything in the repository (code, comments, tests, docs, commit messages) is in English; the dictionaries of other languages are product content.

## Authorship

- The programmer who commits is the author and the sole person responsible; AI is a tool. Do not add `Co-Authored-By`, "Generated with…" or any other attribution to an AI in commits, pull requests, issues or comments.
- Do not commit, push or open pull requests, issues or comments unless the programmer asks.

## Contract

- `openapi.json` and `src/api/` are generated (`pnpm api:pull && pnpm api:generate`): never edit them. No runtime schemas (zod).
- Every error from the API is an `ApiError`; texts are chosen by its `code`, never by its `message`, which is never shown.
- Every error code of the contract has a text in every language (`messages.spec.ts` checks it). An issue code of the API's own validators gets its text in `api.issues` and is declared with `fieldIssueText(error, { issueCodes })`.
- Forms check the generated rules with `bodyRules` and send a `PATCH` with `changedValues`.

## Libraries

- Use the `@wernyx/*` libraries through their public API; do not copy their code into the app. What any app would need is proposed to wernyx-angular, not patched here.
- The error monitoring provider's adapter belongs to the app (`sentry-reporter.ts`).

## Code

- Do not relax types (`any`, `as never`, `@ts-ignore`, non-null `!`), validation, permissions or accessibility.
- Standalone components, signals, Signal Forms, zoneless, `inject`, `host` bindings.
- User-visible texts come from the i18n dictionaries by key, in every language.
- Files are formatted with Prettier (`pnpm format`); generated files are listed in `.prettierignore`.

## Security

- Never store or log tokens, cookies or credentials. The API token lives only in memory (`WxAuthSession`) and is only sent to the API.
- Guards only decide which screen is shown; the API enforces permissions.
- The development proxy's `Origin` rewrite never goes into a production configuration.

## Checks

- Before a change is done: [the app's check script: format, types, `api:check`, `api:coverage`, tests, build].
- End-to-end tests: declare each expected API failure or browser error in the test that causes it; never fulfil the page itself with `page.route`.
```

When wernyx-angular's rules change in a way that affects apps, this template changes with them (see its `AGENTS.md`).
