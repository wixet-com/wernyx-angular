# 0003 — API client generated with orval over TanStack Query

- **Status:** accepted; the zod parts of points 1, 3 and 4 are superseded by [0005](0005-no-runtime-schemas.md)
- **Date:** 2026-12-06
- **Affected:** `@wernyx/api`, `apps/example/orval.config.ts`, [API guide](../api.md)

## Context

`wernyx` publishes an OpenAPI document ready for client generators: stable operation ids, schemas with their limits, a common error envelope (`code`, `message`, `errors`) and cursor listings. The earlier stack shared TypeScript resource definitions between the Node API and the web; with a Rust backend that is no longer possible, and writing the HTTP calls, types and validation by hand would drift from the contract.

## Decision

1. **The client is generated from the contract** with orval: `client: 'angular-query'` for `injectX` functions over `HttpClient` and TanStack Query, and `client: 'zod'` for the schemas of parameters and bodies. The generated code is versioned and never edited; `pnpm api:check` fails when it is stale.
2. **Generated URLs use a fixed `/api` prefix**, and the `@wernyx/api` interceptor maps it to the real base URL, adds the token and turns every failure into `ApiError`. Generated code therefore stays environment-independent.
3. **What is common to every Wernyx API lives in `@wernyx/api`**: the error type and texts, cursor listings read from the generated zod schema (`listContract`, `listParams`), server errors in Signal Forms (`serverErrors`, `fieldIssueKey`) and the TanStack Query defaults.
4. **Form rules come from the generated schemas** (`validateStandardSchema`), so the browser validates with the same limits as the server; the server stays authoritative.

## Rejected alternatives

| Alternative                                           | Why not                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Hand-written services                                 | Drift from the contract; every app repeats the same code                                   |
| `httpResource` / `resource` instead of TanStack Query | Loses cache sharing, invalidation, deduplication and retries that the apps need            |
| orval's `fetch` client with absolute URLs             | Bypasses Angular's `HttpClient` interceptors and bakes the environment into generated code |
| openapi-typescript + a thin fetch wrapper             | Types only; no query functions or schemas to validate forms                                |

## Consequences

- The TanStack adapter is still named `angular-query-experimental`; its API may change, so it is wrapped by `@wernyx/api` and covered by tests.
- The generated error type (`ApiErrorResponse`) matches the shape of `ApiError`, which is what the interceptor actually throws.
- A backend change reaches the app through `pnpm api:pull && pnpm api:generate`, and type errors point at every place affected.
