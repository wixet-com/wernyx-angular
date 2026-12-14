# Data access from an application

The UI library presents data and emits state changes. It does not know resources, endpoints, authenticators or business models; communication and access rules belong to the application and its data client.

## Table with server data

1. Declare the columns and create the table state with `injectDataTable` and `mode: 'server'` in the application component.
2. Consume its `request()` signal to build a reactive query with the chosen data client. Sorting, filters and pagination are part of that query's key; do not reuse a fixed key for different requests.
3. Pass the data, loading state and error to the table. With cursors, return `nextCursor`; with page-based pagination, provide `rowCount`.
4. The table does not download or filter all the rows of a paginated API in memory. The server applies authorization and filters **before** sorting and limiting.
5. Decide the filter options in server mode: they cannot be inferred from a partial page as if it held the whole set.

### With wx-api: orval + `@wernyx/api`

The application uses orval to generate an `injectX` function per operation, and `wx-api-lists` (from `@wernyx/api`) to describe what each listing accepts. `listContract` reads sorting, limits and filters from that description, and `listParams` translates `request()` into the listing parameters:

```ts
const PRODUCTS = listContract(ListProductsQueryParams, { filters: { name: 'contains' } });

readonly table = injectDataTable<Product>({
  columns, mode: 'server', listContract: PRODUCTS,
  data: () => this.page()?.data()?.items,
  nextCursor: () => this.page()?.data()?.next_cursor,
});
readonly products = injectListProducts(() => listParams(this.table.request(), PRODUCTS));
```

Those imports live in the application, **not in UI**: `listContract` is a structural port. Full example in [`src/app/products/products-page.ts`](https://github.com/wixet-com/wernyx-starter/blob/main/reference/frontend/src/app/products/products-page.ts) of wernyx-starter's reference frontend.

The contract limits sorting, filters, page sizes and the length of text filters (wx-api answers `422` to a search shorter than the schema's `minLength`), and uses cursor pagination. Do not silently translate range or partial-search filters into equality: the client must respect the contract that is actually supported.

The table state does not authorize rows or replace server permissions. If there is a session, the application connects its identity to the data client and clears/cancels the cache on transitions (`onIdentityChange: injectApiCacheReset()`); hiding UI actions does not protect the API.

See the `injectDataTable` options in `data-table/data-table-state.ts` and the runnable Storybook examples.
