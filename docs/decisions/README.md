# Decision log

Each record captures a design decision in `wx-angular` that cannot be deduced from the code: the problem, what was decided, the rejected alternatives and what it costs. Behaviour and usage are documented in the guides (`docs/`); the reasons stay here, so the same discussion is not reopened without the same data.

When to write a record: when choosing between reasonable alternatives with security, compatibility or public API consequences, or when changing an earlier decision. A change that only follows an already written rule does not need one.

Format: `NNNN-title.md`, numbered in order and in English. A record is not rewritten when the decision changes: it is marked as "Superseded by NNNN" and a new one is created.

| Record                                                                                                       | Status                                                             |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| [0001 — English for code and documentation](0001-english-texts.md)                                           | Accepted                                                           |
| [0002 — Session cookie at the provider, short-lived JWT in memory](0002-session-cookie-and-in-memory-jwt.md) | Accepted                                                           |
| [0003 — API client generated with orval over TanStack Query](0003-generated-client-over-tanstack-query.md)   | Accepted; zod parts superseded by 0005                             |
| [0004 — Own Tailwind design system instead of Taiga UI](0004-own-tailwind-design-system.md)                  | Accepted                                                           |
| [0005 — No runtime schemas (zod) in the generated client](0005-no-runtime-schemas.md)                        | Accepted; point 3 (server-only body validation) superseded by 0006 |
| [0006 — The contract's basic body rules, checked in the browser](0006-contract-rules-in-the-browser.md)      | Accepted                                                           |
| [0007 — Error monitoring behind a port; the app brings the provider](0007-error-monitoring.md)               | Accepted                                                           |
| [0008 — The example app in its own repository, on the built packages](0008-example-app-repository.md)        | Accepted; the repository superseded by Wernyx 0019                 |
