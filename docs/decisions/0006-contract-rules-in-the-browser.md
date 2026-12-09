# 0006 — The contract's basic body rules, checked in the browser

- **Status:** accepted
- **Date:** 2026-12-07
- **Affected:** `@wixet/api` (`bodyRules`, `BodyRules`, `fieldIssueText`, `wixet-api-forms`, `api.limits` texts), `apps/example` forms, [API guide](../api.md)
- **Supersedes:** point 3 of [0005](0005-no-runtime-schemas.md) ("bodies are validated by the server") and its closing note about generating zod for a form

## Context

Since 0005, a form sends whatever the user typed and shows the server's `422` on each field. That keeps the rules in one place, but every empty or too long field costs a round trip, the message arrives late, and the text is generic ("Invalid length.") because the client does not know the limit.

Most of those mistakes are trivial: an empty required field, a value over `maxLength`, a number out of range, an obviously malformed email. The OpenAPI document already states them, next to the type orval generates.

## Decision

1. **`wixet-api-forms`, a bin of `@wixet/api`, generates the basic rules of every JSON request body** from the OpenAPI document: `export const productCreateRequestRules: BodyRules<ProductCreateRequest> = {…}`. It keeps only `required`, `minLength`/`maxLength`, `format: email` and `minimum`/`maximum`; a body it cannot describe is skipped with a warning. `BodyRules<T>` is a mapped type over the model orval generates, so a missing field or a rule of the wrong kind fails to compile, and `pnpm api:check` fails when the file is stale.
2. **`bodyRules(path, rules)` applies them as Signal Forms validators** (`required`, `requiredError`, `minLengthError`, `maxLengthError`, `minError`, `maxError`, `emailError`). The form is not sent while they fail.
3. **The browser is never stricter than wx-api.** Strings are measured after trimming the surrounding whitespace, in characters rather than UTF-16 units; the email check is a loose shape (`x@y`). A value these checks accept may still be rejected by the server.
4. **The server stays the authority.** Its `422` still goes to each field with `serverErrors`; anything the browser does not check (cross-field rules, uniqueness, enum values, nested bodies) is only validated there.
5. **Errors checked in the browser say the limit** ("At most 100 characters."), through `fieldIssueText` and the `api.limits` texts. Server `length` and `range` issues say it too, from the `params` wx-api sends with them.

Responses are still never validated at runtime, and there is still no zod (points 1, 2 and 4 of 0005 stand).

## Rejected alternatives

| Alternative                                                | Why not                                                                                                                                   |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Keep server-only validation                                | One round trip and a late, generic message for the most common mistakes                                                                   |
| Hand-written Angular validators (`maxLength(p.name, 100)`) | Copies the contract's limits by hand; they drift when the API changes and nothing fails                                                   |
| Generate zod for request bodies (`validateStandardSchema`) | Brings back the dependency 0005 removed (tens of KB) for a handful of numbers                                                             |
| Angular's built-in `minLength`/`maxLength`/`email`         | They count UTF-16 units, do not trim and use a stricter email pattern, so they could reject what the server accepts                       |
| Validate every keyword (`pattern`, `enum`, nested objects) | Regex dialects differ between JSON Schema and JavaScript, and controls already constrain enums; the cost is not worth it for basic checks |

## Consequences

- Empty, blank, too long or out-of-range fields are reported at once, with the limit, and no request is made.
- `pnpm api:generate` runs orval, `wixet-api-lists` and `wixet-api-forms`; `pnpm api:check` covers the three outputs.
- An app adds `wixet-api-forms openapi.json src/api/body-rules.ts` to its generation and passes the rules to `form()`.
- A `PATCH` form uses the update body's rules: its fields are optional, but a string with `minLength >= 1` cannot be blank, so a cleared field is reported in the browser instead of being sent.
