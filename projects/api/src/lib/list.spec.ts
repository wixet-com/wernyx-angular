import { describe, expect, it } from 'vitest';
import { listContract, listParams, nextCursor, type ListQuery } from './list';

// The types and description orval and `wx-api-lists` generate for `GET /products` of wernyx-starter's reference backend.
interface ListProductsParams {
  limit?: number;
  after?: string;
  sort?: 'id' | 'name';
  direction?: 'asc' | 'desc';
  name?: string;
  active?: boolean;
}
const listProductsQuery: ListQuery<ListProductsParams> = {
  limit: { min: 1, max: 100, default: 20 },
  sort: { values: ['id', 'name'], default: 'id' },
  direction: { default: 'desc' },
  params: { name: { type: 'string', minLength: 1, maxLength: 100 }, active: { type: 'boolean' } },
};

describe('list contract from the generated description', () => {
  const contract = listContract(listProductsQuery, {
    filters: { name: 'contains', active: 'boolean' },
  });

  it('reads sorting, bounds and default values', () => {
    expect(contract).toMatchObject({
      paging: 'cursor',
      sortKeys: ['id', 'name'],
      defaultSort: 'id',
      defaultDirection: 'desc',
      defaultLimit: 20,
      minLimit: 1,
      maxLimit: 100,
      filters: { name: 'contains', active: 'boolean' },
    });
    expect(contract.isSortKey('name')).toBe(true);
    expect(contract.isSortKey('price')).toBe(false);
    expect(contract.isLimit(100)).toBe(true);
    expect(contract.isLimit(101)).toBe(false);
    expect(contract.isLimit(2.5)).toBe(false);
  });

  it('fails at startup if a filter the list does not have is declared', () => {
    // @ts-expect-error: `price` is not a list parameter
    expect(() => listContract(listProductsQuery, { filters: { price: 'equals' } })).toThrow(
      /price/,
    );
  });

  it('fails if the filter kind does not match the contract', () => {
    expect(() => listContract(listProductsQuery, { filters: { active: 'contains' } })).toThrow(
      /active/,
    );
    expect(() => listContract(listProductsQuery, { filters: { name: 'boolean' } })).toThrow(/name/);
  });

  it('types the parameters with the generated types', () => {
    const params = listParams({ sorting: [], filters: {}, pageSize: 20, cursor: null }, contract);
    const name: string | undefined = params.name;
    const active: boolean | undefined = params.active;
    // @ts-expect-error: `price` is not a contract filter
    void params.price;
    expect([name, active]).toEqual([undefined, undefined]);
  });

  it('reads the length bounds of text filters and does not send a term the API would reject', () => {
    // `GET /users` of the reference backend: substring search with at least 3 characters.
    interface ListUsersParams {
      limit?: number;
      after?: string;
      sort?: 'id' | 'first_name' | 'last_name';
      direction?: 'asc' | 'desc';
      first_name?: string;
      last_name?: string;
    }
    const listUsersQuery: ListQuery<ListUsersParams> = {
      limit: { min: 1, max: 100, default: 20 },
      sort: { values: ['id', 'first_name', 'last_name'], default: 'id' },
      direction: { default: 'desc' },
      params: {
        first_name: { type: 'string', minLength: 3, maxLength: 100 },
        last_name: { type: 'string', minLength: 3, maxLength: 100 },
      },
    };
    const users = listContract(listUsersQuery, {
      filters: { first_name: 'contains', last_name: 'contains' },
    });
    expect(users.filterLengths).toEqual({
      first_name: { min: 3, max: 100 },
      last_name: { min: 3, max: 100 },
    });
    expect(contract.filterLengths).toEqual({ name: { min: 1, max: 100 } });

    const request = (filters: Record<string, unknown>) => ({
      sorting: [],
      filters,
      pageSize: 20,
      cursor: null,
    });
    expect(listParams(request({ first_name: ' an ', last_name: 'Gómez' }), users)).toEqual({
      limit: 20,
      sort: 'id',
      direction: 'desc',
      last_name: 'Gómez',
    });
    expect(listParams(request({ first_name: 'x'.repeat(101) }), users)).not.toHaveProperty(
      'first_name',
    );
    // Characters, not UTF-16 units: three emoji are three characters.
    expect(listParams(request({ first_name: '😀😀😀' }), users)).toHaveProperty(
      'first_name',
      '😀😀😀',
    );
  });

  it('fails at startup if the description is inconsistent', () => {
    const broken = (patch: Partial<ListQuery<ListProductsParams>>) =>
      listContract<ListProductsParams>({ ...listProductsQuery, ...patch });
    expect(() => broken({ limit: { min: 1, max: 100, default: 500 } })).toThrow(/limit/);
    expect(() => broken({ limit: { min: 0, max: 100, default: 20 } })).toThrow(/limit/);
    expect(() => broken({ sort: { values: ['name'], default: 'id' } })).toThrow(/sort/);
  });

  it('the description must cover every parameter the generated type has', () => {
    const incomplete: ListQuery<ListProductsParams> = {
      ...listProductsQuery,
      // @ts-expect-error: `active` is missing; a regenerated type with a new filter fails to compile
      params: { name: { type: 'string' } },
    };
    const unknownSort: ListQuery<ListProductsParams> = {
      ...listProductsQuery,
      // @ts-expect-error: `price` is not a sort value of the generated type
      sort: { values: ['price'], default: 'id' },
    };
    expect([incomplete, unknownSort]).toHaveLength(2);
  });

  it('translates the table request and discards what is not accepted', () => {
    expect(
      listParams(
        {
          sorting: [
            { id: 'price', desc: true },
            { id: 'name', desc: false },
          ],
          filters: { name: '  lámpara ', active: false, price: '10', empty: '' },
          pageSize: 500,
          cursor: 'c1',
        },
        contract,
      ),
    ).toEqual({
      limit: 20,
      sort: 'name',
      direction: 'asc',
      after: 'c1',
      name: 'lámpara',
      active: false,
    });
  });

  it('without sorting uses the contract one and does not send empty filters', () => {
    expect(
      listParams({ sorting: [], filters: { name: '   ' }, pageSize: 50, cursor: null }, contract),
    ).toEqual({
      limit: 50,
      sort: 'id',
      direction: 'desc',
    });
  });

  it('nextCursor only continues if there is more', () => {
    expect(nextCursor({ items: [], has_more: true, next_cursor: 'n' })).toBe('n');
    expect(nextCursor({ items: [], has_more: false, next_cursor: 'n' })).toBeUndefined();
    expect(nextCursor({ items: [], has_more: true, next_cursor: null })).toBeUndefined();
  });
});
