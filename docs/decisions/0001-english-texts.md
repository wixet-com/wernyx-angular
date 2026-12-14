# 0001 — English for code and documentation

- **Status:** accepted
- **Date:** 2026-12-06
- **Affected:** all code, comments, tests, Storybook stories, `docs/`, `projects/ui/docs/`, `README.md`, `CHANGELOG.md`, `AGENTS.md`, `CONTRIBUTING.md`

## Context

The libraries were brought over from an earlier project written in Spanish: comments, guides, test names and error texts. `wx-api`, the backend this repository is the counterpart of, writes everything in English ([its record 0003](https://github.com/wixet-com/wernyx/blob/main/crates/wx-api/docs/decisions/0003-english-texts.md)), and its error `message` texts already arrive in English. Mixing both languages across the stack would make the base harder to adopt and to read next to the backend.

## Decision

1. **Everything in the repository, in English:** code, comments and JSDoc, test names, error texts thrown by the libraries, Storybook stories, the guides and the markdown files. Commit messages, pull requests, issues and review comments too.
2. **Product texts stay per language.** The i18n dictionaries are content, not documentation: `WX_EN`/`WX_ES`, `API_EN`/`API_ES` and the application's dictionaries keep both languages. Components never hard-code UI text.
3. **Test data in other languages** is kept where the text itself is what is tested: Spanish locale formatting, plural rules, accents and Unicode.

## Rejected alternatives

| Alternative                                         | Why not                                                                 |
| --------------------------------------------------- | ----------------------------------------------------------------------- |
| Keep Spanish                                        | Inconsistent with `wx-api`; hinders adoption and external contributions |
| Translate only the code, leave the guides for later | Leaves the repository in two languages in the meantime                  |
| Drop the Spanish dictionaries                       | Spanish is a supported product language, not a documentation choice     |

## Consequences

- Error texts thrown by the libraries (`Error` messages, `AuthError.message` of adapters) are English; applications choose user-facing texts by stable `code`.
- New guides, stories and tests are written in English from the start.
