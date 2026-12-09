import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { describeLists, pascal, render } from './wixet-api-lists.mjs';

const page = [
  {
    in: 'query',
    name: 'limit',
    schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
  },
  { in: 'query', name: 'after', schema: { type: 'string', minLength: 1, maxLength: 4096 } },
  { in: 'query', name: 'sort', schema: { type: 'string', enum: ['id', 'name'], default: 'id' } },
  {
    in: 'query',
    name: 'direction',
    schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
  },
];

function document(parameters, extra = {}) {
  return {
    paths: {
      '/users/{id}/products': {
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        get: { operationId: 'list_user_products', parameters },
        post: { operationId: 'create_product' },
      },
      '/products/{id}': { get: { operationId: 'get_product', parameters: [] } },
    },
    ...extra,
  };
}

describe('wixet-api-lists', () => {
  it('names the parameters type like orval', () => {
    assert.equal(pascal('list_user_products'), 'ListUserProducts');
    assert.equal(pascal('listUsers'), 'ListUsers');
  });

  it('describes only list operations, with their query parameters and references resolved', () => {
    const lists = describeLists(
      document(
        [
          ...page,
          { $ref: '#/components/parameters/Name' },
          { in: 'query', name: 'active', schema: { type: ['boolean', 'null'] } },
        ],
        {
          components: {
            parameters: {
              Name: { in: 'query', name: 'name', schema: { $ref: '#/components/schemas/Name' } },
            },
            schemas: { Name: { type: 'string', minLength: 3, maxLength: 100 } },
          },
        },
      ),
    );
    assert.deepEqual(lists, [
      {
        id: 'list_user_products',
        path: '/users/{id}/products',
        query: {
          limit: { min: 1, max: 100, default: 20 },
          sort: { values: ['id', 'name'], default: 'id' },
          direction: { default: 'desc' },
          params: {
            name: { type: 'string', minLength: 3, maxLength: 100 },
            active: { type: 'boolean' },
          },
        },
      },
    ]);
  });

  it('renders typed constants', () => {
    const source = render(document(page), './model');
    assert.match(source, /import type \{ ListUserProductsParams \} from '\.\/model';/);
    assert.match(
      source,
      /export const listUserProductsQuery: ListQuery<ListUserProductsParams> = \{/,
    );
    assert.match(source, /params: \{\},/);
  });

  it('fails when a list is not a wx-api ListQuery', () => {
    const without = (name, schema) =>
      page.map((parameter) => (parameter.name === name ? { ...parameter, schema } : parameter));
    assert.throws(
      () => describeLists(document(without('limit', { type: 'integer', maximum: 100 }))),
      /"limit" needs/,
    );
    assert.throws(
      () => describeLists(document(without('sort', { type: 'string', enum: ['id'] }))),
      /"sort" must/,
    );
    assert.throws(
      () => describeLists(document(without('direction', { type: 'string' }))),
      /"direction" must/,
    );
    assert.throws(
      () =>
        describeLists(
          document([...page, { in: 'query', name: 'tags', schema: { type: 'array' } }]),
        ),
      /"tags" query parameter/,
    );
  });
});
