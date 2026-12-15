# 0009 — Wernyx branding in the design system

- **Status:** accepted
- **Affected:** `@wernyx/ui`

Each application should get the same Wernyx identity from the library stylesheet and the shared
logo and sign-in components. The package ships the original light and dark symbols. The theme
selects the symbol through a CSS token, so assets load from the application's build and can follow
the theme on first paint.

Applications can customize the semantic CSS tokens and set the brand name on the components.
Keeping the defaults in the reference app would require each application to reproduce overrides.
Fetching the symbols from the brand repository at runtime would add a network dependency and make
the rendered version depend on upstream changes.
