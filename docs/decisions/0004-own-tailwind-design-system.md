# 0004 — Own Tailwind design system instead of Taiga UI

- **Status:** accepted
- **Date:** 2026-12-06
- **Affected:** `@wernyx/ui`, [design system guide](../../projects/ui/docs/design-system.md)

## Context

An earlier frontend used Taiga UI; the following one built `@wernyx/ui` on Tailwind with `--ui-*` tokens, inspired by Taiga's look and interaction details. Both are liked. Combining them in one application was considered and discarded: two styling systems, two sets of tokens and overlapping components.

## Decision

`@wernyx/ui` remains the design system: Angular components styled with Tailwind 4 and `--ui-*` tokens, accessibility from `@angular/aria` and the CDK, light and dark themes, typed i18n and Storybook. Taiga UI stays a source of inspiration for behaviour and visual detail, not a dependency.

## Rejected alternatives

| Alternative                    | Why not                                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Taiga UI                       | Its own styling and theming model, harder to adapt to Tailwind utilities in application templates; heavier dependency surface |
| Taiga UI and Tailwind together | Two token systems and duplicated components; inconsistent result                                                              |
| Headless components only       | Every app would restyle the same components                                                                                   |

## Consequences

- Components, accessibility and their tests are maintained here; new components are added to `@wernyx/ui` with stories and tests.
- Applications style their own screens with Tailwind utilities on the same tokens, so they follow the theme automatically.
