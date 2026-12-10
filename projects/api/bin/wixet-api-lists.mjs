#!/usr/bin/env node
/*
 * Generates the description of every wx-api list (`ListQuery`) from the OpenAPI document, so
 * `listContract` from `@wixet/api` knows what the API accepts without a runtime schema library:
 *
 *   wixet-api-lists <openapi.json> <output.ts> [--models ./model]
 *
 * A list is a GET operation with the `limit`, `after`, `sort` and `direction` query parameters. For each
 * one it writes `export const <operationId>Query: ListQuery<<OperationId>Params> = {…}`, typed with the
 * parameters type orval generates, so the compiler checks one against the other.
 *
 * It fails (exit 1) when a list does not have the shape of a wx-api `ListQuery`: better at generation
 * time than a table that asks for something the API rejects.
 */
import { realpathSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const PAGE_KEYS = ['limit', 'after', 'sort', 'direction'];

/** `list_user_products` → `ListUserProducts`, like orval names the parameters type. */
export function pascal(id) {
  return id
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('');
}

export function camel(id) {
  const name = pascal(id);
  return name[0].toLowerCase() + name.slice(1);
}

export function resolve(document, value) {
  let current = value;
  for (let depth = 0; current && typeof current.$ref === 'string'; depth++) {
    if (depth > 32 || !current.$ref.startsWith('#/'))
      throw new Error(`unsupported reference ${current.$ref}`);
    current = current.$ref
      .slice(2)
      .split('/')
      .map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'))
      .reduce((node, key) => node?.[key], document);
  }
  if (!current) throw new Error(`unresolved reference ${value.$ref}`);
  return current;
}

/** `type` of an OpenAPI 3.1 schema, ignoring `null` (`["string", "null"]`). */
export function typeOf(schema) {
  const types = Array.isArray(schema.type)
    ? schema.type.filter((type) => type !== 'null')
    : [schema.type];
  return types.length === 1 ? types[0] : undefined;
}

function fail(operation, message) {
  throw new Error(`${operation}: ${message}`);
}

function describeParam(operation, name, schema) {
  const type = typeOf(schema);
  if (type === 'boolean') return { type };
  if (type === 'integer' || type === 'number') {
    return { type, ...pick(schema, ['minimum', 'maximum']) };
  }
  if (type === 'string') {
    const param = { type, ...pick(schema, ['minLength', 'maxLength']) };
    if (Array.isArray(schema.enum))
      param.enum = schema.enum.filter((value) => typeof value === 'string');
    return param;
  }
  return fail(
    operation,
    `the "${name}" query parameter has an unsupported type ${JSON.stringify(schema.type)}`,
  );
}

function pick(object, keys) {
  return Object.fromEntries(
    keys.filter((key) => typeof object[key] === 'number').map((key) => [key, object[key]]),
  );
}

/** Lists of the document, in path order. */
export function describeLists(document) {
  const lists = [];
  for (const [path, item] of Object.entries(document.paths ?? {})) {
    const operation = item.get;
    if (!operation) continue;
    const parameters = [...(item.parameters ?? []), ...(operation.parameters ?? [])]
      .map((parameter) => resolve(document, parameter))
      .filter((parameter) => parameter.in === 'query');
    const query = new Map(
      parameters.map((parameter) => [parameter.name, resolve(document, parameter.schema ?? {})]),
    );
    if (!PAGE_KEYS.every((key) => query.has(key))) continue;

    const id = operation.operationId;
    const label = `GET ${path}`;
    if (typeof id !== 'string' || !id) fail(label, 'a list needs an operationId');

    const limit = query.get('limit');
    if (typeOf(limit) !== 'integer') fail(id, '"limit" must be an integer');
    if (typeof limit.maximum !== 'number' || typeof limit.default !== 'number') {
      fail(id, '"limit" needs a maximum and a default value');
    }
    const sort = query.get('sort');
    if (!Array.isArray(sort.enum) || !sort.enum.length || !sort.enum.includes(sort.default)) {
      fail(id, '"sort" must be an enum with a default value');
    }
    const direction = query.get('direction');
    if (direction.default !== 'asc' && direction.default !== 'desc') {
      fail(id, '"direction" must default to asc or desc');
    }
    const params = {};
    for (const [name, schema] of query) {
      if (!PAGE_KEYS.includes(name)) params[name] = describeParam(id, name, schema);
    }
    lists.push({
      id,
      path,
      query: {
        limit: { min: limit.minimum ?? 1, max: limit.maximum, default: limit.default },
        sort: { values: sort.enum, default: sort.default },
        direction: { default: direction.default },
        params,
      },
    });
  }
  return lists;
}

export function literal(value, indent) {
  if (Array.isArray(value)) return `[${value.map((item) => literal(item, indent)).join(', ')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (!entries.length) return '{}';
    const inner = `${indent}  `;
    const key = (name) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : `'${name}'`);
    const flat = entries.every(
      ([, item]) => !item || typeof item !== 'object' || Array.isArray(item),
    );
    if (flat)
      return `{ ${entries.map(([name, item]) => `${key(name)}: ${literal(item, inner)}`).join(', ')} }`;
    return `{\n${entries.map(([name, item]) => `${inner}${key(name)}: ${literal(item, inner)},`).join('\n')}\n${indent}}`;
  }
  return typeof value === 'string'
    ? `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`
    : String(value);
}

export function render(document, models) {
  const lists = describeLists(document);
  const types = lists.map((list) => `${pascal(list.id)}Params`).sort();
  const lines = [
    '/**',
    ' * Generated by wixet-api-lists (@wixet/api) from the OpenAPI document.',
    ' * Do not edit manually.',
    ' */',
    "import type { ListQuery } from '@wixet/api';",
  ];
  if (types.length) lines.push(`import type { ${types.join(', ')} } from '${models}';`);
  for (const list of lists) {
    lines.push(
      '',
      `/** \`GET ${list.path}\` (\`${list.id}\`). */`,
      `export const ${camel(list.id)}Query: ListQuery<${pascal(list.id)}Params> = ${literal(list.query, '')};`,
    );
  }
  return `${lines.join('\n')}\n`;
}

async function main(argv) {
  const [input, output, ...rest] = argv;
  const modelsAt = rest.indexOf('--models');
  const models = modelsAt === -1 ? './model' : rest[modelsAt + 1];
  if (!input || !output || !models) {
    console.error('Usage: wixet-api-lists <openapi.json> <output.ts> [--models ./model]');
    process.exit(2);
  }
  const document = JSON.parse(await readFile(input, 'utf8'));
  await writeFile(output, render(document, models));
}

// pnpm links the package into node_modules: the path the bin was started from is a symlink,
// while import.meta.url is the real path of the module.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`wixet-api-lists: ${error.message}`);
    process.exit(1);
  });
}
