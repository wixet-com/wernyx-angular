# Creating an app from this base

`apps/example` is the template. A new app does the same with its own API.

## 1. Dependencies

Until the libraries are published, they are installed as tarballs:

```sh
# in wx-angular
pnpm build:libs
(cd dist/ui && pnpm pack) && (cd dist/api && pnpm pack) && (cd dist/auth && pnpm pack) && (cd dist/monitoring && pnpm pack)
# in the app
pnpm add ../wx-angular/dist/ui/wixet-ui-0.1.0.tgz ../wx-angular/dist/api/wixet-api-0.1.0.tgz ../wx-angular/dist/auth/wixet-auth-0.1.0.tgz ../wx-angular/dist/monitoring/wixet-monitoring-0.1.0.tgz
pnpm add @tanstack/angular-query-experimental @tanstack/angular-table better-auth lucide echarts @sentry/browser
pnpm add -D orval tailwindcss @tailwindcss/postcss
```

With published packages, `@wixet/ui/styles/ui.css` already includes `@source` for its templates.

## 2. Contract and client

Copy `apps/example/orval.config.ts` and your API's `openapi.json`. `api:generate` runs orval and then `wixet-api-lists openapi.json src/api/list-queries.ts` and `wixet-api-forms openapi.json src/api/body-rules.ts` (both installed with `@wixet/api`). Add the `api:pull`, `api:generate`, `api:check` and, if every operation should have a screen, `api:coverage` scripts (see `package.json` and `scripts/`). The generated client is versioned, so a review shows what changed in the API.

## 3. Configuration

Copy `app.config.ts` and change only:

- `provideWixetApi({ baseUrl })` if the API is not behind `/api` on the same origin.
- The sign-in adapter (`betterAuthAdapter({ baseURL })` or another, see [auth.md](auth.md)).
- The icons you use by name.
- Error monitoring: copy `monitoring.ts`, `sentry-reporter.ts` and their specs, report start-up failures from `main.ts` as the example does, and give the build its DSN and release ([monitoring.md](monitoring.md)).

Keep `withNavigationErrorHandler(reloadOnStaleBuild())` in `provideRouter`: after a deployment, a tab left open loads the page again instead of failing on a chunk that no longer exists. To publish the app, follow [deployment.md](deployment.md) (one origin, caching and security headers).

Styles (`styles.css`):

```css
@import 'tailwindcss';
@import '@wixet/ui/styles/ui.css';
```

And `public/boot.js` plus its `<script>` in `index.html`, to apply the theme and language before Angular starts.

## 4. Texts

`messages.ts` merges the library's texts, the API's and yours, and registers the type so a misspelled key does not compile:

```ts
export const APP_EN = { ...WX_EN, ...API_EN, orders: { … } };
export const APP_ES: Translation<typeof APP_EN> = { ...WX_ES, ...API_ES, orders: { … } };
declare module '@wixet/ui' { interface WxRegister { messages: typeof APP_EN } }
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

Copy the tests in `apps/example` as a starting point: the listing contract test warns when the API changes, and the drawer tests cover creation, the checks made in the browser (nothing is sent) and `422` errors on each field against a simulated backend (`HttpTestingController`).
