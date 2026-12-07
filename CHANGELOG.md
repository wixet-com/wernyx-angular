# Changelog

Changes in `wx-angular` by version, in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format. The libraries follow [semantic versioning](https://semver.org/); while they are `0.x`, a minor version may break.

Each breaking entry is marked **(breaking)** and says how to migrate.

## [Unreleased]

### Added

- `wx-angular` repository: base for Angular frontends on top of wx-api APIs, with three libraries and an example app.
- `@wixet/ui` 0.1.0: design system (Tailwind 4, `--ui-*` tokens, themes, typed i18n, icons, data table and charts), brought over from `wixet-stack/wixet-ui`. In server mode, the table accepts the contract's `contains` filters as a text filter.
- `@wixet/api` 0.1.0: `provideWixetApi` (HttpClient + TanStack Query), interceptor with base URL, Bearer token, one retry after `401` and `ApiError`; `listContract`/`listParams` for cursor listings described by the contract; `serverErrors` and `fieldIssueKey` for Signal Forms; `API_EN`/`API_ES` texts.
- `@wixet/auth` 0.1.0: provider-independent `WixetAuth` (in-memory token with early renewal and a cache cleared on identity change), `authGuard`, `guestGuard`, `provideAuthNavigation`, and the `@wixet/auth/better-auth` adapter (cookie session and EdDSA JWT from the `jwt` plugin).
- `apps/example`: client generated with orval from the wx-api-example OpenAPI; sign-in, products (table with filter, sort and cursor; create, edit and delete) and account. Development proxy for the API and Better Auth.
- Scripts `api:pull`, `api:generate` and `api:check`.
- Authorship policy (`CONTRIBUTING.md`): `.githooks/commit-msg` hook enabled with `pnpm hooks`, and `pnpm authorship`, part of `pnpm check`.
- Decision log in `docs/decisions/`.
- `@wixet/api`: `ListContract.filterLengths`, read from the contract's `minLength`/`maxLength`; `listParams` does not send a text filter outside those bounds (wx-api would answer `422`).
- `@wixet/ui`: text filters accept `minLength`/`maxLength` (`WxColumnFilter`, and `filterLengths` in `WxListContract`); the editor shows "At least N characters" and does not apply a shorter term. `textFitsLength` helper. `wxInput` gains `[wxInputDescribedBy]` and `[wxInputInvalid]` for inputs outside `wx-field`.
- `apps/example` covers every operation of wx-api-example: product page (`GET /products/{id}`), user directory (`GET`/`POST /users`, `GET`/`DELETE /users/{id}`, `409 user_in_use`), latest products through `GET /users/{id}/products`, account deletion (`DELETE /me`) and the local user's name from `GET /me`.
- `@wixet/api`: `changedValues(form)`, the body of a wx-api `PATCH` with the changed fields only; the example's product edit uses it.
- `@wixet/api`: `wixet-api-lists` bin, which writes a typed `ListQuery<XParams>` description of every wx-api listing from the OpenAPI document ([decision 0005](docs/decisions/0005-no-runtime-schemas.md)).
- `@wixet/api`: forms check the contract's basic rules in the browser ([decision 0006](docs/decisions/0006-contract-rules-in-the-browser.md)). The `wixet-api-forms` bin writes a typed `BodyRules<XRequest>` per JSON request body (required, `minLength`/`maxLength`, email format, `minimum`/`maximum`); `bodyRules(path, rules)` applies them to a Signal Forms model, never more strictly than wx-api (strings trimmed and counted in characters). `fieldIssueText` and the `api.limits` texts say the limit ("At most 100 characters."). The example's product and user drawers no longer send an empty, blank or too long field.
- `@wixet/api`: `apiIssueKey(code, known)` and `fieldIssueText(error, { issueCodes })` translate the app's own issue codes. The example never shows the server's English `message` on a field (a code without text shows "Invalid value." in the user's language), and `messages.spec.ts` fails when the contract declares an error code without a text.
- `@wixet/auth`: tabs stay in step. `WixetAuth` posts each identity change on a `BroadcastChannel` (`crossTab`, `wixet-auth` by default) and the other tabs check the session at once. `AccessToken.subject` (filled by the Better Auth adapter from the JWT `sub`, with the new `jwtSubject`) stops a tab from using a token of another user signed in from another tab: it changes identity and clears the cache first. `dispose()` closes the channel; `provideWixetAuth` calls it.
- `@wixet/ui`: `reloadOnStaleBuild()`, a router navigation error handler that loads the page again when a lazy chunk of a previous deployment no longer exists (at most once every 10 s). The example registers it.
- `docs/deployment.md`: one origin for app, API and Better Auth, `Cache-Control` per file type, `404` for missing assets, keeping previous builds, security headers and an nginx example. The example's production build no longer inlines critical CSS, so it works with `script-src 'self'`.
- `@wixet/api`: server `length` and `range` issues say their limit in the user's language. `ApiValidationIssue.params` (`min`, `max`, `equal`, `exclusive_min`, `exclusive_max`; only known finite numbers are kept) reaches `ServerValidationError.params`, and `fieldIssueText` picks the broken bound from the field's value ("At most 100 characters.", "Minimum 1."). New `api.limits` texts (`lengthBetween`, `lengthEqual`, `between`, `greaterThan`, `lessThan`); numbers in `min`/`max` are formatted per language.
- Scripts `api:coverage` (every contract operation is used by the example) and `api:outdated` (the contract copy matches the API's). Both `api:check` and `api:coverage` are part of `pnpm check`.

### Changed

- Contract wx-api-example 0.2.0. `@wixet/api` adds the texts of `account_not_linked` and of the `invalid_type`, `invalid_value` and `unknown_field` issues, and drops `invalid_request` (every `422` is now `validation_error`). The example shows the user page with first and last name (`GET /users/{id}` returns `UserRecord`), seeds that page's cache with the user `POST /users` returns, explains `403 account_not_linked` in the shell, and takes `user_in_use` from the generated error enum.
- `@wixet/ui` no longer depends on `tailwind-variants`: components use internal `variants()`/`slotVariants()` helpers that concatenate classes with the same types. The library bundled `tailwind-merge`, which only one combination relied on (segmented radio group, size `s`); its classes no longer conflict. The rendered classes are the same for every component option, and the example app's initial JavaScript shrinks by about 40 KB (11 KB compressed).
- **(breaking)** No zod ([decision 0005](docs/decisions/0005-no-runtime-schemas.md)). orval no longer generates `src/api/zod/`; `listContract` takes the generated `listXQuery` instead of a zod schema (`listContract(listProductsQuery, …)`), and `ZodObjectLike` is gone. Forms no longer use `validateStandardSchema`: the server's `422` goes to each field with `serverErrors`. `fieldIssueKey` maps server codes and Angular validators, not zod issues. Migration: drop the zod output from `orval.config.ts`, add `wixet-api-lists openapi.json src/api/list-queries.ts` to `api:generate`, and replace the schema imports. The example app's JavaScript shrinks by about 118 KB.
- `pnpm api:check` compares the regenerated client file by file instead of using `git diff`, so it also works before the first commit and catches added or removed files.
- Code, comments, tests, error texts thrown by the libraries and documentation are now in English ([decision 0001](docs/decisions/0001-english-texts.md)). The Spanish dictionaries (`WX_ES`, `API_ES`) are kept. Applications that matched library error texts must match by `code` instead.
- `WX_MESSAGES` in `@wixet/ui` is typed with the library's texts (the guaranteed minimum), so it compiles the same from sources as from the package with registered app dictionaries.
