# Data: orval, `@wernyx/api` and TanStack Query

The app does not write HTTP calls: orval generates them from the API's OpenAPI document and `@wernyx/api` provides what is common (where the API is, the token, errors and the cache). The reasons are in [decision 0003](decisions/0003-generated-client-over-tanstack-query.md).

## 1. Generate the client

`pnpm api:generate` writes, from `openapi.json`:

- `src/api/endpoints/<tag>/` and `src/api/model/` (orval, `orval.config.ts` in the reference frontend, split by tag): `injectListProducts`, `injectCreateProduct`… over `HttpClient` and TanStack Query, and the types.
- `src/api/list-queries.ts` (`wx-api-lists`, a bin of `@wernyx/api`): what each listing accepts (`listProductsQuery`…), typed with orval's `XParams`.
- `src/api/body-rules.ts` (`wx-api-forms`, a bin of `@wernyx/api`): the basic rules of each JSON request body (`productCreateRequestRules`…), typed with orval's model.

There are no runtime schemas (zod): types check the contract at compile time ([decision 0005](decisions/0005-no-runtime-schemas.md)). Forms check the contract's basic rules in the browser and the server validates the rest ([decision 0006](decisions/0006-contract-rules-in-the-browser.md)).

```sh
# in an app
orval --config orval.config.ts \
  && wx-api-lists openapi.json src/api/list-queries.ts \
  && wx-api-forms openapi.json src/api/body-rules.ts
```

`baseUrl: '/api'` makes every generated URL start with `/api`. It is not the real address: it is the prefix the interceptor recognizes.

The app's scripts around it, as wernyx-starter's reference frontend has them (`package.json` and `scripts/`):

```sh
pnpm api:pull && pnpm api:generate   # new contract → new client
pnpm api:check                       # the generated client matches openapi.json (part of pnpm check)
pnpm api:coverage                    # every operation is used by the app (part of pnpm check)
pnpm api:outdated                    # openapi.json matches the API's own contract
```

`api:coverage` keeps the reference frontend in step with the reference backend: when the API gains an operation, the check fails until a screen uses its `injectX` (or the operation is listed, with a reason, in `SKIPPED` in its `scripts/api-coverage.mjs`). An app made from this base can keep the same check.

## 2. Register the API

```ts
providers: [
  provideWxApi({ baseUrl: environment.apiUrl }), // without baseUrl: same origin (/api/...)
  provideApiCredentials(() => inject(WxAuthSession)), // who provides the token
];
```

`provideWxApi` registers `HttpClient` (with `fetch`) and TanStack Query with a sensible `QueryClient` (30 s `staleTime`, retries only for transient errors, no retries for mutations). It accepts its own `interceptors` (they run first) and its own `queryClient`.

The interceptor only touches URLs with the prefix:

1. Replaces `/api/...` with `baseUrl/...`.
2. Adds `Authorization: Bearer <token>` when there is a session. Other URLs never receive the token.
3. On a `401`, asks for a new token and retries **once**; if it fails again, it notifies the session (`unauthorized`), which checks whether it is still open.
4. Turns any error into an `ApiError` (`status`, `code`, `errors`, `requestId`, `retryable`). Without a connection: `status 0`, `code: 'network_error'`.

## 3. Read

```ts
readonly summary = injectAccountSummary();      // summary.data(), isPending(), isError(), error()…
```

### Cursor listings

wx-api paginates with a cursor (`limit`, `after`, `sort`, `direction` and filters). `listContract` reads what the listing accepts from the generated description; declaring a filter that does not exist does not compile (and fails at startup from plain JavaScript):

```ts
import { listProductsQuery } from './api/list-queries';

const PRODUCTS = listContract(listProductsQuery, { filters: { name: 'contains' } });

readonly table = injectDataTable<Product>({
  columns, mode: 'server', listContract: PRODUCTS,
  data: () => this.page()?.data()?.items,
  nextCursor: () => this.page()?.data()?.next_cursor,
});
readonly products = injectListProducts(() => listParams(this.table.request(), PRODUCTS));
```

`listParams` translates the table state (sort, filters, page size and cursor) into valid parameters: an unsupported sort or an out-of-range size falls back to the default, and text filters are trimmed and only sent when they fit the contract's `minLength`/`maxLength` (`contract.filterLengths`). For example, `GET /users` searches with at least 3 characters: the table explains it and does not apply a shorter term, and `listParams` never sends one. Each combination is a different cache key.

Filters: `'contains'` (text, substring), `'equals'` (equality, the table offers it as a list of options) and `'boolean'`. The parameter type in the contract must match. When the API changes a listing, the regenerated `list-queries.ts` stops compiling against orval's types until both agree.

## 4. Write

```ts
private readonly create = injectCreateProduct();
readonly productForm = form(this.model);

save() {
  return submit(this.productForm, async () => {
    try {
      await this.create.mutateAsync({ data: this.model() });
      return undefined;
    } catch (error) {
      return serverErrors(this.productForm, error, { errorMessage: (e) => i18n.t(apiErrorKey(e)) });
    }
  });
}
```

- The browser checks the contract's basic rules before sending: `form(model, (path) => bodyRules(path, productCreateRequestRules))`. It covers a required or blank string, length, numeric range and email shape, never stricter than wx-api (strings are trimmed and counted in characters). Do not copy limits into Angular validators by hand: the rules are generated ([decision 0006](decisions/0006-contract-rules-in-the-browser.md)).
- The server stays the authority: whatever the browser does not check (uniqueness, cross-field rules, enums, nested bodies) comes back as a `422` that `serverErrors` puts on the field.
- Editing sends a `PATCH` with the changed fields only: `changedValues(form)` (a field left out keeps its value; wx-api rejects `null`). Use the update body's rules (`productUpdateRequestRules`): a cleared field is then reported in the browser; `{}` means nothing to send.
- `serverErrors` puts each problem of a `422 validation_error` on its field (`name`, `child.name`, `children[0].name`); anything that is not about a field (`404`, `409`…) goes to the root form. An error that is not an `ApiError` is rethrown.
- `fieldIssueKey(error)` gives the common text key (`api.issues.length`, `required`, `range`, `email`, `url`) for a server error or an Angular validator. `fieldIssueText(error)` also gives the limit of a length or range checked in the browser (`api.limits.maxLength` with `{ max: 100 }` → "At most 100 characters."); the reference app uses it in `injectFieldError()`.
- After writing, invalidate whatever depends on the change: `queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() })`. When several queries depend on it (both product listings and the account summary in the reference app), gather them in one function, like `injectProductsChanged()` in the reference frontend's [`src/app/products/product-cache.ts`](https://github.com/wixet-com/wernyx-starter/blob/main/reference/frontend/src/app/products/product-cache.ts).

## 5. Error texts

`API_EN`/`API_ES` bring the texts for wx-api's common codes. They are merged with the app's:

```ts
export const APP_EN = { ...WX_EN, ...API_EN, products: { … } };
i18n.t(apiErrorKey(error));                       // api.errors.not_found…
i18n.t(apiErrorKey(error, Object.values(ApiErrorResponseUserInUseCode)));   // app-specific codes in api.errors
```

Each error response of the contract names its codes (`ApiErrorResponse_user_in_use`, with a `code` enum), so orval types the error of every `injectX` as the union of what that operation can answer, and generates a constant per code set. Take app-specific codes from those constants (see `DELETE_USER_ERRORS` in `users/user-cache.ts`) rather than writing them by hand, and compare `error()?.code` against the literal union:

```ts
readonly notLinked = computed(() => this.me.error()?.code === 'account_not_linked');   // shell.ts
```

The union describes the API only: at runtime the error is always an `ApiError`, which can also be `network_error` (no connection) or `unexpected_response`, codes the contract cannot list.

Every `422` is `validation_error`, with `errors` keyed by path (`name`, `address.city`, `items[0].name`) and `__all__` for the whole body; `serverErrors` puts each one on its field or on the form. `403 account_not_linked` means the sign-in is valid but the API has no account for that identity (for example, a profile without a name): the reference app says it once, in the shell.

App-specific codes need their text in every language, added to `api.errors` without losing the common ones:

```ts
api: { ...API_EN.api, errors: { ...API_EN.api.errors, user_in_use: 'This user still has products: delete them first.' } },
```

Every text is the app's, in the user's language: the server's `message` is always English and is never shown. A `length` or `range` issue carries its limits in `params` (`{ min: 1, max: 100 }`); `fieldIssueText` turns them into `api.limits` texts ("At most 100 characters."), choosing the bound the field's value broke, with numbers formatted per language. A field problem with a code that has no text shows `api.issues.invalid_value` ("Invalid value."), and an error with an unknown code shows `api.errors.generic`. If the API has its own issue codes (a custom validator), add their texts to `api.issues` and declare them: `fieldIssueText(error, { issueCodes: ['dates'] })`.

A new language is one more dictionary typed as `typeof APP_EN`, so a missing key fails to compile. The reference app's `messages.spec.ts` also fails when the contract declares an error code (any `ApiErrorResponseXCode` orval generates) that has no text in `api.errors`, so a new backend code cannot reach a screen untranslated.

## Cache and user changes

When the identity changes (sign in, sign out, another user), `injectApiCacheReset()` cancels in-flight requests and clears the cache **before** the new user is published. It is wired in `provideWxAuthSession({ onIdentityChange })`.
