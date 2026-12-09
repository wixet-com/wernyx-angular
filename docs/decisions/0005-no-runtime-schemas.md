# 0005 — No runtime schemas (zod) in the generated client

- **Status:** accepted; point 3 superseded by [0006](0006-contract-rules-in-the-browser.md)
- **Date:** 2026-12-07
- **Affected:** `@wixet/api` (`listContract`, `fieldIssueKey`, `wixet-api-lists`), `apps/example/orval.config.ts`, [API guide](../api.md)
- **Supersedes:** points 1, 3 and 4 of [0003](0003-generated-client-over-tanstack-query.md) where they mention zod

## Context

orval generated, next to the client, zod schemas for every parameter list and body. The app used them for three things: validating forms in the browser (`validateStandardSchema`), reading what a listing accepts (`listContract`: sort values, `limit` bounds, filter lengths) and translating zod issue codes (`fieldIssueKey`). That cost about 118 KB of JavaScript (zod and the schemas, roughly 9 % of the example app) and one more dependency to keep in step.

The contract is generated from the same Rust code that serves it, and the backend's contract tests check it. TypeScript types already make the frontend fail to compile when the contract changes.

## Decision

1. **orval generates only the `angular-query` client and the types.** No `client: 'zod'` output.
2. **Responses are never validated at runtime.** A strict schema would turn a compatible backend change (a new field, a new enum value) into a failure in a frontend that is already deployed.
3. **Bodies are validated by the server.** Its `422 validation_error` (`ApiErrorResponse`, one `ValidationIssue` list per field path) goes to each form control through `serverErrors`, so the rules live in one place.
4. **What listings accept is generated as plain data.** `wixet-api-lists`, a bin of `@wixet/api`, reads the OpenAPI document and writes one `ListQuery<XParams>` constant per `ListQuery` operation, typed with the parameters type orval generates. A missing or extra filter, or a sort value the type does not have, fails to compile; `listContract` checks the rest at startup.

If a form ever needs instant validation in the browser, zod may be generated from the same contract **for that request body only**, never for responses.

## Rejected alternatives

| Alternative                                             | Why not                                                                                         |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Keep zod for forms and listings                         | ~118 KB for rules the server already enforces; listings only need a few numbers and enum values |
| Hand-written Angular validators                         | Duplicates the contract's limits and drifts from them                                           |
| Import `openapi.json` in the app and read it at runtime | Ships the whole contract to the browser and loses compile-time checks                           |
| `zod/mini`                                              | Smaller, but the same runtime coupling and orval does not generate it                           |

## Consequences

- An invalid form is sent and the server answers `422`: one round trip instead of an instant message. Errors still appear on each field, with the same texts.
- `listContract` takes the generated `ListQuery` description instead of a zod schema **(breaking)** for anyone who used 0.1.0 sources; `ZodObjectLike` is gone.
- `fieldIssueKey` maps server codes and Angular's built-in validators (`required`, `email`, `minLength`/`maxLength`, `min`/`max`); it no longer reads zod issues.
- `pnpm api:generate` runs orval and then `wixet-api-lists`; `pnpm api:check` covers both outputs.
