# Tests

## In the library

| Change                           | Test                                                                  |
| -------------------------------- | --------------------------------------------------------------------- |
| Pure rule (dates, sizes, state)  | unit spec of the function (`date-utils.spec.ts`, `file-size.spec.ts`) |
| Component with logic             | spec with a test host (`input-files.spec.ts`, `tabs.spec.ts`)         |
| New text                         | covered by `i18n.spec.ts` (same keys in every language)               |
| New icon in a component or story | covered by `icons.spec.ts` (it must be registered)                    |
| New component or variant         | story in `x.stories.ts` with all its states                           |

| Command          | What it does                                                                    |
| ---------------- | ------------------------------------------------------------------------------- |
| `pnpm test`      | Vitest (`ng test ui`, jsdom) over `src/`, `chart/` and `data-table/`            |
| `pnpm typecheck` | Types of specs, stories and Storybook                                           |
| `pnpm storybook` | Visual catalogue at http://localhost:6006 (light/dark and es/en in the toolbar) |
| `pnpm check`     | Types, tests, library build and Storybook build                                 |

The fake data for stories and the playground lives in `src/lib/playground/` (`story-fixtures.ts`,
`table-fixtures.ts`, `chart-fixtures.ts`): the library is not published with it.

## In an app that uses it

- **Locate elements like a user** (Testing Library or Playwright): `getByRole`, `getByLabel`,
  `getByText`. Never CSS classes. If you cannot locate something by role and name, it is probably
  an accessibility problem of the component: fix it here.
- **Texts:** tests that check texts depend on the language. Pin the browser language
  (`locale: 'es-ES'` in Playwright) and search for the text in the tests before changing a dictionary.
- **Page components are not unit tested:** they are composition; the end-to-end tests of wernyx-starter's reference frontend cover them.
  Logic is extracted into pure functions or services and tested there.

### TanStack Query with TestBed

- **TanStack synchronizes through effects:** after each action alternate
  `await vi.advanceTimersByTimeAsync(0)` (or `Promise.resolve()`) and `TestBed.tick()`.
- Test `QueryClient` with `retry: false, gcTime: 0`.
- **jsdom is not "visible":** with `refetchIntervalInBackground: false` polling does not run unless
  you call `focusManager.setFocused(true)`. To simulate being offline: `onlineManager.setOnline(false)`.
  Restore them in `afterEach`.
- To simulate **leaving the page**, create the `injectX()` function in its own injector
  (`createEnvironmentInjector`) and destroy it.
