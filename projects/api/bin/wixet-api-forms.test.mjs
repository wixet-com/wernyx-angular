import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { describeBodies, render } from './wixet-api-forms.mjs';

const json = (ref) => ({ content: { 'application/json': { schema: { $ref: ref } } } });

function document(schemas, paths) {
  return {
    paths,
    components: { schemas, requestBodies: { Patch: json('#/components/schemas/ItemUpdate') } },
  };
}

const schemas = {
  ItemCreate: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 100 },
      email: { type: ['string', 'null'], format: 'email' },
      kind: { enum: ['a', 'b'] },
      quantity: { $ref: '#/components/schemas/Quantity' },
      tags: { type: 'array', items: { type: 'string' } },
    },
  },
  ItemUpdate: {
    type: 'object',
    properties: { name: { type: 'string', minLength: 1, maxLength: 100 } },
  },
  Quantity: { type: 'integer', minimum: 1, maximum: 10 },
  Mixed: {
    type: 'object',
    properties: { value: { oneOf: [{ type: 'string' }, { type: 'integer' }] } },
  },
};

describe('wixet-api-forms', () => {
  it('describes each JSON body once, with the basic rules of each property', () => {
    const warnings = [];
    const bodies = describeBodies(
      document(schemas, {
        '/items': { post: { requestBody: json('#/components/schemas/ItemCreate') }, get: {} },
        '/items/{id}': { patch: { requestBody: { $ref: '#/components/requestBodies/Patch' } } },
        '/items/copy': { put: { requestBody: json('#/components/schemas/ItemCreate') } },
      }),
      (message) => warnings.push(message),
    );
    assert.deepEqual(warnings, []);
    assert.deepEqual(
      bodies.map((body) => [body.name, body.label]),
      [
        ['ItemCreate', 'POST /items'],
        ['ItemUpdate', 'PATCH /items/{id}'],
      ],
    );
    assert.deepEqual(bodies[0].rules, {
      name: { type: 'string', required: true, minLength: 1, maxLength: 100 },
      email: { type: 'string', format: 'email' },
      kind: { type: 'string' },
      quantity: { type: 'integer', minimum: 1, maximum: 10 },
      tags: { type: 'array' },
    });
    assert.deepEqual(bodies[1].rules, { name: { type: 'string', minLength: 1, maxLength: 100 } });
  });

  it('skips with a warning what it cannot describe', () => {
    const warnings = [];
    const bodies = describeBodies(
      document(schemas, {
        '/inline': {
          post: {
            requestBody: { content: { 'application/json': { schema: { type: 'object' } } } },
          },
        },
        '/mixed': { post: { requestBody: json('#/components/schemas/Mixed') } },
        '/quantity': { post: { requestBody: json('#/components/schemas/Quantity') } },
      }),
      (message) => warnings.push(message),
    );
    assert.deepEqual(bodies, []);
    assert.equal(warnings.length, 3);
    assert.match(warnings[1], /Mixed: the "value" property has no single type/);
  });

  it('writes typed constants', () => {
    const output = render(
      document(schemas, {
        '/items/{id}': { patch: { requestBody: { $ref: '#/components/requestBodies/Patch' } } },
      }),
      './model',
    );
    assert.match(output, /import type \{ BodyRules \} from '@wixet\/api';/);
    assert.match(output, /import type \{ ItemUpdate \} from '\.\/model';/);
    assert.match(
      output,
      /export const itemUpdateRules: BodyRules<ItemUpdate> = \{\n  name: \{ type: 'string', minLength: 1, maxLength: 100 \},\n\};/,
    );
  });
});
