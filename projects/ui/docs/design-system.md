# Design system

The default Wernyx theme pairs charcoal surfaces with a restrained orange accent. Thin
borders and compact controls define the layout, with orange reserved for primary actions,
active navigation, focus and brand details.

## Before writing HTML

1. Look for the component in the catalogue below (or in Storybook: `pnpm storybook`).
2. If it does not exist and you will need it in more than one app, create it here (`src/lib`) first
   ([ui-components.md](ui-components.md)).
3. Use token utilities only. If a token is missing, add it in `styles/themes.css`
   (light **and** dark) and expose it in `styles/ui.css` (`@theme inline`).

## Tokens

The Wernyx palette lives in `styles/themes.css`. It includes orange (`#FE6503`, `#BE3E00`),
charcoal (`#212D36`, `#1A222A`), the dark canvas (`#111820`) and white (`#FFFFFF`).
Components use the semantic `--ui-*` tokens, which `styles/ui.css` exposes as Tailwind utilities.

| Use                  | Utility                                                                             |
| -------------------- | ----------------------------------------------------------------------------------- |
| App canvas           | `bg-background` (set by `body`)                                                     |
| Blocks / surfaces    | `bg-surface`, floating `bg-surface-solid`, fill `bg-surface-muted`                  |
| Borders              | `border-border`, hover `border-border-strong`                                       |
| Text                 | `text-fg`, secondary `text-fg-muted`, headings `text-heading`                       |
| Main action          | `bg-primary text-primary-fg`, hover `bg-primary-hover`                              |
| Action tint ("flat") | `bg-primary-soft`, `hover:bg-primary-soft-hover`, `text-primary`                    |
| States               | `text-{info,success,warning,danger}` + background `bg-*-soft`                       |
| Chart series         | `--ui-chart-1…8` (applied by `wx-chart`); custom legend swatches `bg-chart-1…`      |
| Focus                | `--ui-focus` outlines keyboard focus. Utilities include `ring-focus`.               |
| Radii                | `rounded-control` (4px) and `rounded-card` (6px)                                    |
| Shadows              | `shadow-card` (almost none), `shadow-soft` (hover), `shadow-popup` (menus, dialogs) |
| Typography           | Manrope (only one), `font-mono` for IDs/code; numbers with `tabular-nums`           |

## Customize an application

Import the design system and put your overrides after it in the application's global stylesheet.
Override semantic tokens in `:root` for the light theme and in `:root[data-theme='dark']` for the
dark theme. Keep text, hover, focus and chart tokens readable against the surfaces where they appear.
Tokens derived from the primary color, such as `--ui-primary-soft`, follow the new primary color.

```css
@import 'tailwindcss';
@import '@wernyx/ui/styles/ui.css';

:root {
  --ui-primary: #245786;
  --ui-primary-hover: #19446f;
  --ui-primary-fg: #ffffff;
  --ui-brand: #8dc7ff;
  --ui-brand-panel: #162840;
  --ui-radius-control: 0.375rem;
  --ui-logo-image: url('/brand/icon-light.svg');
}

:root[data-theme='dark'] {
  --ui-primary: #8dc7ff;
  --ui-primary-hover: #b7dcff;
  --ui-primary-fg: #111820;
  --ui-logo-image: url('/brand/icon-dark.svg');
}
```

In this example, serve the two symbols from the app's `public/brand/` directory. The logo keeps
each symbol's aspect ratio. Set the brand name with `brand="Acme"` on `wx-logo` and
`wx-auth-layout`, and pass a product label with `product` when needed. The sign-in layout also
accepts translated `headline` and `features` inputs and a `wxAuthFooter` slot. Use
`--ui-brand-panel-fg` to change the panel's text color when changing its background.

The Wernyx symbols ship with the package and switch with `data-theme`. Their source is the
[Wernyx brand assets](https://github.com/wixet-com/wernyx/tree/main/assets).

## Visual language

**Yes**

- Layered opaque surfaces; separation by colour and 1px border, not by shadow.
- A single header per page: `wx-page-header` (H1 24–28px, bold, tight tracking).
- Hierarchy through weight and colour (`font-semibold text-heading` vs `text-fg-muted`), not huge sizes.
- Primary button = one main action per area. Everything else `outline`, `secondary` (flat) or `ghost`.
- [Lucide](https://lucide.dev/icons) icons with `<svg wxIcon>` at 16–18px, in `text-fg-muted` unless they indicate state.
- Loading with `wx-skeleton` in the shape of the content; empty states with `wx-empty-state`.
- Messages with `wx-notification` (tone + icon + text), never a loose red paragraph.
- Spacing in multiples of 4px; `gap-8` between page sections, `gap-4` inside.

**No ("generic AI look")**

- Radial glows, background grids, `backdrop-blur` on content, glassmorphism.
- Pills (`rounded-full`) on buttons, cards or containers. (Fine on avatars, dots, switches.)
- Large, coloured shadows on cards.
- "Eyebrow" badges above every heading, greetings and filler text ("✨ Powered by AI").
- Gradients on buttons or text.
- `text-4xl`+ in dashboards; invented decorative data or states ("All systems operational").
- Arbitrary colours (`bg-[#…]`, `text-red-500`), emojis as icons.

## Catalogue (`@wernyx/ui`, `@wernyx/ui/data-table`, `@wernyx/ui/chart`)

| I need…                                 | Use                                                                                                                                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page title + actions                    | `<wx-page-header heading description back backLabel>` + `[wxPageHeaderActions]`                                                                                                                                    |
| Button / link that looks like a button  | `<button wxButton appearance="secondary" size="s" iconStart="plus" [loading]>` — appearances: `primary`, `secondary`, `outline`, `ghost`, `danger`; sizes: `s`, `m`, `l`                                           |
| Content block                           | `<wx-card>` (`interactive` if clickable)                                                                                                                                                                           |
| List of navigable resources             | `<ul wxList><li><a wxListItem>`                                                                                                                                                                                    |
| Data to compare by columns              | `<div wxTableContainer><table wxTable>` + `th[wxSortHeader]` (sortable, `aria-sort`); `wx-num` for figures                                                                                                         |
| Table with filters, sorting, pagination | `injectDataTable({ columns, data })` + `<wx-data-table [table] [label]>` (filter by type in `meta.filter`, local or server, optional URL; cards on the phone). See [ui-components.md](ui-components.md#data-table) |
| Key figure of a dashboard               | `<wx-kpi label [value] [delta] deltaLabel positive="down">` (arrow + sign + colour; optional sparkline with `sparklineOptions()` + `wx-chart`)                                                                     |
| Chart (lines, bars, donut…)             | `<wx-chart [options] [label] class="h-72">` (Apache ECharts with the theme; no colours in `options`). See [ui-components.md](ui-components.md#charts)                                                              |
| Date / date range                       | `<wx-date-picker>` / `<wx-date-range-picker>` in a `wx-field` (Signal Forms; ISO days `'2026-10-05'`); standalone `<wx-calendar>`                                                                                  |
| Floating panel with controls            | `WxPopovers.open(Component, { origin, ariaLabel })` + `<wx-popover heading>` (bottom sheet on the phone). For help text: `wxTooltip`                                                                               |
| Record (label → value)                  | `<dl wxDescriptionList><div><dt>…</dt><dd>…</dd></div></dl>`; `wx-mono` for ids                                                                                                                                    |
| Form field                              | `<wx-field label hint error [invalid]>` + `input/textarea[wxInput]`; on its own, `[wxInputDescribedBy]` and `[wxInputInvalid]`                                                                                     |
| Password                                | `wxInput` + `<button [wxPasswordToggle]="input">`                                                                                                                                                                  |
| Short, fixed select (filters)           | `<select wxNativeSelect>` inside `wx-field`                                                                                                                                                                        |
| Select with template / search           | `<wx-select>`, `<wx-combobox>` (+ remote `wxSearch()`)                                                                                                                                                             |
| One option among a few (2–6)            | `<wx-radio-group [options] appearance>` in a `wx-field` (Signal Forms) — `list`, `segmented` (period, view), `card` (with icon and description)                                                                    |
| Checkbox / switch                       | `<wx-checkbox>`, `<button wxSwitch>`                                                                                                                                                                               |
| Notice / error / success                | `<wx-notification tone="danger" heading closable>` — tones: `info`, `success`, `warning`, `danger`                                                                                                                 |
| Status (icon + text)                    | `<wx-status status="online">Text</wx-status>` (`online`, `processing`, `warning`, `error`)                                                                                                                         |
| Tag                                     | `<wx-badge tone>`                                                                                                                                                                                                  |
| Loading (real content)                  | `<h2 [wxSkeleton]="loading()">{{ name() }}</h2>`; no data yet: `[wxSkeleton]="loading() && 'Sample text'"`                                                                                                         |
| Loading (loose placeholders)            | `<wx-skeleton class="h-4 w-40" />`, paragraphs `<wx-skeleton-lines [lines]="3" />`, in a `role="status"` container + `aria-label`                                                                                  |
| Title that is not final yet             | `<wx-page-header [loading]="…">`; breadcrumbs: `{ label, loading: true }`                                                                                                                                          |
| Empty / unavailable                     | `<wx-empty-state heading description [icon]>` + projected action                                                                                                                                                   |
| Upload files                            | `<wx-input-files label accept multiple hint (filesChange)>`                                                                                                                                                        |
| File list                               | `<ul wxFileList><li wx-file [file] status tone [progress]>` + `button[wxFileAction]`                                                                                                                               |
| Progress                                | `<progress wxProgress>`                                                                                                                                                                                            |
| Tabs / menu                             | `WX_TABS` (Angular Aria), `WX_MENU` (Angular Aria)                                                                                                                                                                 |
| Confirm an action                       | `await inject(WxDialogs).confirm({ heading, message, action })` → boolean                                                                                                                                          |
| Confirm a deletion                      | `confirmDelete({ name, action, requireTyping? })` (alertdialog, focus on Cancel)                                                                                                                                   |
| Create something by name                | `promptName({ heading, action, validate? })` → name or null                                                                                                                                                        |
| Side panel (detail, editing)            | `WxDrawers.open(Component, { ariaLabel, data, size })` + `<wx-drawer heading>` + `[wxDrawerActions]` (full screen on the phone)                                                                                    |
| Collapsible content (FAQ, advanced)     | `WX_ACCORDION`: `ngAccordionGroup wxAccordion` + `<h3><button ngAccordionTrigger wxAccordionTrigger [panel]>` + `wxAccordionPanel`                                                                                 |
| Multi-step process                      | `<wx-stepper [steps] [(current)] label>` (the page renders the content of each step with `@switch`)                                                                                                                |
| Modal with a form                       | your own component with `<wx-dialog>` + `[wxDialogActions]` (example: `src/lib/playground/example-form-dialog.ts`)                                                                                                 |
| Confirm that something went well        | `inject(WxToaster).success(text)` (errors to resolve: `wx-notification` on the page)                                                                                                                               |
| Brief help about a control              | `[wxTooltip]="text"` (description, not name; nothing essential)                                                                                                                                                    |
| Avatar / logo                           | `<wx-avatar name>`, `<wx-logo product>` (`compact`: symbol only)                                                                                                                                                   |
| Sign-in screen                          | `<wx-auth-layout product [headline] [features]>` + the form inside + `wxAuthFooter`                                                                                                                                |
| Sign in / sign up / recover             | `<wx-sign-in (signedIn)>` inside `wx-auth-layout`; the app wires `provideWxAuth(() => inject(WxAuthSession))`. All the logic (steps, MFA, errors) is inside                                                        |
| Where am I (detail pages)               | `[breadcrumbs]` in `wx-page-header` (`wx-breadcrumbs`); the last crumb is the current page                                                                                                                         |
| Block title with item count             | `<wx-resource-header heading count>` + `[wxResourceActions]`; `count` with `formatLoadedCount()` ("25+")                                                                                                           |
| Refresh showing when                    | `<wx-refresh [updatedAt]="list.updatedAt()" [loading] (refresh)>` (REAL time of the response)                                                                                                                      |
| Code, JSON, commands                    | `<wx-code-block language="json" [code] wrap>` (with copy; no syntax highlighting)                                                                                                                                  |
| Identifiers                             | `font-mono` + `<button [wxCopy]="id" [label]>` next to it                                                                                                                                                          |
| Change language (without a menu)        | `<wx-language-switch />` (in Settings: `select[wxNativeSelect]`)                                                                                                                                                   |
| Read-only value in a form               | `<input wxInput readonly>` (own style, no classes on top)                                                                                                                                                          |

## Console language

Designed for service consoles (reference: cloud consoles such as AWS), not for marketing sites:

- **Top bar** with the `topbar-*` tokens (the same in both themes): brand, search and account.
- **Generated navigation** from the app configuration, nothing hard-wired in templates.
- **Detail pages** with breadcrumbs down to the resource, with real names (not ids).
- **Listings** with a counter ("Orders (4)", "25+" if there are more pages: never an invented total),
  time of the last query and refresh.
- **States** with icon + tone text (`wx-status`), **IDs** in monospace with copy.
- **Every visible value is real**: if the API does not provide it, it is not shown (no filler KPIs).

## Known pitfalls

- Native `<select>` with options from a `@for`: mark the chosen one with `[selected]` on each
  `<option>`, not with `[value]` on the `<select>` (the options are created afterwards and the browser
  would leave the first one selected).

## Texts

- Every text comes from the typed dictionaries in Spanish and English ([i18n.md](i18n.md)).
- Error messages: what happened + what the user can do. No raw technical details.
