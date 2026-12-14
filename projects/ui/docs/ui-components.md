# Creating or changing `@wernyx/ui` components

`src/lib` (and the secondary entry points `data-table/` and `chart/`) is the design system: generic,
free of business logic, documented and with a story.

## Recipe

1. **Native element?** If one exists (`button`, `input`, `select`, `progress`, `a`), use an
   attribute selector on it (`button[wxButton]`, `select[wxNativeSelect]`) instead of
   wrapping it. You keep keyboard, forms, `disabled`, `routerLink`… without forwarding anything.
2. **Complex behaviour?** (keyboard, focus, popups, ARIA roles) → Angular Aria
   (`@angular/aria`) or CDK (Overlay, Dialog). We only add the styling.
3. **Signal API:** `input()`, `input.required()`, `model()`, `output()`. Booleans with
   `transform: booleanAttribute` so you can write `<wx-x disabled>`.
4. **Variants with `variants()`/`slotVariants()`** (`src/lib/variants/variants.ts`) in a single place.
   Classes are concatenated, not merged (there is no `tailwind-merge`), so two options must not touch
   the same property: when a combination changes padding or text size, put it in `compoundVariants`
   for every size instead of overriding a base class.
5. **Classes on `host`** (not a wrapper `<div>`) so the consumer can add layout
   classes (`class="mt-4 w-full"`).
6. **Do not** set `changeDetection: ChangeDetectionStrategy.OnPush`: it is the default in
   Angular 22.
7. **Accessibility:** an accessible name is mandatory (warn in dev if it is missing, like `wxButton`),
   `aria-hidden` on decorative icons, colour never as the only carrier of information,
   `role="alert"` only for urgent content.
8. **Theme:** token utilities only; check light and dark.
9. **Story** `x.stories.ts` next to the component with every state (and an `AllX` showcase).
10. **Export** from `src/public-api.ts` (or the `public-api.ts` of its secondary entry point) and add it to the catalogue in
    [design-system.md](design-system.md).
11. **Spec** if it has logic (events, transformations): see `files/input-files.spec.ts`.

## Comments

The library files explain **why** they are built that way (accessibility decisions,
rejected alternatives). Keep that tone: brief, in English, above what it explains.

## Minimal template

```ts
@Component({
  selector: 'wx-thing',
  host: { '[class]': 'classes()' },
  template: `<ng-content />`,
})
export class WxThing {
  readonly tone = input<'neutral' | 'danger'>('neutral');
  protected readonly classes = computed(() => thingStyles({ tone: this.tone() }));
}
```

## Do not

- Components that inject data services or know business models (`Order`,
  `Customer`). That is an app component.
- Styles of a library component overridden from outside with `!important` or with classes that
  change its look (`class="rounded-xl bg-…"` on `wxInput`). If a variant is missing, add it.
- Icons as `<img>` or emojis. Use `<svg wxIcon="x">` (registered name: `WX_LIBRARY_ICONS` in `src/lib/icon/icon.ts` for the
  library, `provideWxIcons()` for the app's) or
  `[wxIcon]` with the icon data (`import { X } from 'lucide'`). Do not use `@lucide/angular`:
  each icon was a ~4 kB component; here each icon is its data (~200 bytes).

## Controls with Signal Forms

New controls implement `FormValueControl` or `FormCheckboxControl` from
`@angular/forms/signals`. Binding the value is not enough: keep disabled, touched, reset
and the focus of the native control. Test real events and `whenStable()` without forced detection
between interactions.

`wx-checkbox` and `button[wxSwitch]` support `[formField]` and keep `[(checked)]` for use
without a form. Both expose `disabled`, `touched`, `name` and the `touch` event on blur.
The checkbox forwards `focus()` to its inner input. The switch needs an accessible name
on the button (`aria-label` or `aria-labelledby`); its visual content is not a label.

```html
<wx-checkbox [formField]="fields.newsletter">{{ 'settings.newsletter' | t }}</wx-checkbox>
<button
  wxSwitch
  [formField]="fields.notifications"
  [attr.aria-label]="'settings.notifications' | t"
></button>
```

The consuming component imports `FormField`, `WxCheckbox` and `WxSwitch`, and builds
`fields` with `form(signal({ newsletter: false, notifications: true }))` (or with the adapter
of its operation's contract). It needs neither `FormsModule` nor duplicated validators.

## Data table

`@wernyx/ui/data-table` (secondary entry point: the app needs `@tanstack/angular-table`).
TanStack Table underneath, our view on top. A page
uses it like any `injectX`: it creates it in a field and renders it.

```ts
const col = wxColumns<Order>();
// Outside the component (stable reference). If they depend on the language: computed(() => [...]).
const COLUMNS = [
  col.accessor('name', { header: 'Name', meta: { filter: { type: 'text' }, mobile: 'title' } }),
  col.accessor('status', {
    header: 'Status',
    meta: { filter: { type: 'multiSelect', options: STATUS_OPTIONS } },
  }),
  col.accessor('size', { header: 'Size', meta: { filter: { type: 'number' }, align: 'end' } }),
  col.accessor('created_at', { header: 'Created', meta: { filter: { type: 'date' }, format: 'date' } }),
];

protected readonly orders = injectDataTable({
  columns: COLUMNS,
  data: () => this.list.orders(),
  getRowId: (order) => order.id,
  selectable: true,          // checkboxes + bulk actions bar
  url: true,                 // sorting, filters and page in the URL (optional)
});
```

```html
<wx-data-table [table]="orders" [label]="'orders.title' | t" [loading]="…" [error]="…" (retry)="…">
  <ng-template wxCell="status" let-order>…</ng-template>
  <!-- cell with its own template -->
  <div wxTableActions><button wxButton …>Delete</button></div>
  <!-- bulk actions -->
  <a wxTableEmpty wxButton routerLink="…">Create the first one</a>
  <!-- empty state action -->
</wx-data-table>
```

- **`meta`** of each column: `filter` (`text`, `number`, `select`, `multiSelect`, `date`,
  `boolean`; shape of each value in `data-table-filters.ts`), `align: 'end'` for figures,
  `format` (`date`, `datetime`, `number`) if there is no `cell`, `label` if the `header` is not text,
  `mobile: 'title' | 'hidden'` for the phone card.
- **Local** (default): pass ALL the rows; TanStack sorts, filters and paginates. The options of
  a `select`/`multiSelect` without `options` come from the data.
- **Server**: `mode: 'server'` + `rowCount` (pages) or `paging: 'cursor'` + `nextCursor`. The
  table requests nothing: `orders.request()` (sorting, filters, page/cursor) goes into the query key of
  an `injectX` (recipe in [data-access.md](data-access.md#table-with-server-data)). In this
  mode the options of list filters are mandatory.
- To connect the contract of a Wernyx listing, pass `listContract: listContract(listXQuery, { filters })`
  from `@wernyx/api` in the application (the description `wx-api-lists` generates). It is a structural port: the UI
  does not import `@wernyx/api`. It limits sorting to allowed keys, disables
  multi-sort and caps page sizes at the maximum. It takes the default sorting and size from
  the contract and uses its cursor pagination (rejects `paging: 'pages'`; accepts `none`). It only offers equality if the column
  declares `select` with options (or `boolean`); `text` means "contains" and numeric
  and date ranges are not silently turned into equality. The contract's `filterLengths` set the
  bounds of each text filter: the editor shows "At least N characters", does not apply a shorter
  term and drops one that arrives in the URL. Tables without a contract keep their generic
  behaviour (a column can still set `filter: { type: 'text', minLength, maxLength }`).
- `paging: 'none'` + `[hasMore]`/`(loadMore)` for "load more" APIs.
- On the phone (< 640 px) each row is a card, filters open in a bottom sheet and
  sorting is chosen with a select. Nothing to do.
- Do not create tables with `injectTable()` in pages: if something is missing, it is added here (with its
  story in `UI/Data table` and its tests in `projects/ui/data-table/*.spec.ts`).

## Charts

`@wernyx/ui/chart` (secondary entry point: the app needs `echarts`):
[Apache ECharts](https://echarts.apache.org/en/option.html) with the library theme. You pass the ECharts option as is; colours, typography, axes, tooltip, language and
number and date formatting are set by the component.

```ts
// computed: if the data or the language changes, the chart repaints by itself
protected readonly requests = computed<WxChartOptions>(() => ({
  tooltip: { trigger: 'axis' },
  legend: {},
  xAxis: { type: 'time' },
  yAxis: { type: 'value' },
  series: [
    { name: this.i18n.t('…'), type: 'line', data: this.stats.daily().map((d) => [d.day, d.count]) },
  ],
}));
```

```html
<wx-card>
  <h2 class="m-0 mb-3 text-sm font-semibold text-heading">{{ '…' | t }}</h2>
  @if (stats.empty()) {
  <wx-empty-state … />
  } @else {
  <wx-chart [options]="requests()" [label]="'…' | t" [loading]="stats.loading()" class="h-72" />
  }
</wx-card>
```

- **No colours** in `options`: the theme uses `--ui-chart-1…8` (light and dark), in series
  order. If a series needs a meaningful colour (errors in red), do not use a `#hex`:
  add the token and let the theme read it.
- **`label`** is mandatory (accessible name). ECharts adds a description of the series and their
  first data points; with `description` you replace it with a summary ("Up 12 %").
- **Always a legend or labels** when there is more than one series: colour never stands alone.
- **Height** with a class (`h-64`, `h-80`); the width is the container's and adapts by itself.
- **`(itemClick)`** gives the clicked series, name and value (navigate to the detail, filter).
- `renderer="canvas"` only with thousands of points; SVG by default.
- **Real data only** (see "Every visible value is real" in [design-system.md](design-system.md)): a chart without an endpoint behind it is not added.
- Another chart type (sankey, treemap, map)? Register it in `echarts-setup.ts` and add its
  type to `WxChartOptions` (`chart-options.ts`). ECharts is downloaded with the first chart, not
  on the initial load.
