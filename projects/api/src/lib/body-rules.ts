import {
  emailError,
  maxError,
  maxLengthError,
  minError,
  minLengthError,
  required,
  requiredError,
  validate,
  type PathKind,
  type SchemaPath,
  type SchemaPathRules,
  type SchemaPathTree,
  type ValidationError,
} from '@angular/forms/signals';

/** Rules of a string field of a request body, as the contract declares them. */
export interface StringBodyRule {
  readonly type: 'string';
  /** Listed in the schema's `required`. */
  readonly required?: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly format?: 'email';
}

/** Rules of a numeric field of a request body. */
export interface NumberBodyRule {
  readonly type: 'integer' | 'number';
  readonly minimum?: number;
  readonly maximum?: number;
}

/** A field the browser does not check (booleans, objects, arrays): the server validates it. */
export interface OtherBodyRule {
  readonly type: 'boolean' | 'object' | 'array';
}

export type BodyRule = StringBodyRule | NumberBodyRule | OtherBodyRule;

/** The path of one top-level field of the form model. */
type ChildPath = SchemaPath<unknown, SchemaPathRules.Supported, PathKind.Child>;

type RuleFor<V> = [NonNullable<V>] extends [string]
  ? StringBodyRule
  : [NonNullable<V>] extends [number]
    ? NumberBodyRule
    : OtherBodyRule;

/**
 * The basic rules of a request body (`T`), one per field. `wixet-api-forms` generates them from the
 * OpenAPI document typed with the body type orval generates, so a missing field or a rule of the wrong
 * kind fails to compile.
 */
export type BodyRules<T extends object> = { readonly [K in keyof T & string]-?: RuleFor<T[K]> };

/**
 * Applies the basic rules of the contract to a Signal Forms model, so the browser answers at once instead
 * of waiting for a `422`. It only checks what is cheap and certain: a blank string (`required`), length,
 * numeric range and email shape. The server stays the authority: anything else, or anything these
 * checks let through, still comes back as a `422` that `serverErrors` puts on the field.
 *
 * The checks are never stricter than wx-api: strings are measured after trimming the surrounding
 * whitespace and counted in characters, not UTF-16 units.
 *
 *   protected readonly form = form(this.model, (path) => bodyRules(path, productCreateRequestRules));
 *
 * A string field with `minLength >= 1` cannot be blank, even when it is optional (a `PATCH` body): if it
 * is sent, it must have a value.
 */
export function bodyRules<T extends object>(
  path: SchemaPathTree<T>,
  rules: NoInfer<BodyRules<T>>,
): void {
  for (const [key, rule] of Object.entries<BodyRule>(rules)) {
    const field: unknown = Reflect.get(path, key);
    // A field the contract has but the form does not edit.
    if (isSchemaPath(field)) applyRule(field, rule);
  }
}

function applyRule(path: ChildPath, rule: BodyRule): void {
  if (rule.type === 'string') {
    const notBlank = rule.required === true || (rule.minLength ?? 0) >= 1;
    // `required` also marks the control as required (the `required` attribute, `aria-required`).
    if (notBlank) required(path);
    validate(path, ({ value }) => stringIssue(value(), rule, notBlank));
  } else if (rule.type === 'integer' || rule.type === 'number') {
    validate(path, ({ value }) => numberIssue(value(), rule));
  }
}

function stringIssue(
  value: unknown,
  rule: StringBodyRule,
  notBlank: boolean,
): ValidationError.WithoutFieldTree | undefined {
  if (typeof value !== 'string' || value === '') return undefined; // `''` is `required`'s case.
  const text = value.trim();
  if (text === '') return notBlank ? requiredError() : undefined;
  const length = [...text].length;
  if (rule.minLength !== undefined && length < rule.minLength)
    return minLengthError(rule.minLength);
  if (rule.maxLength !== undefined && length > rule.maxLength)
    return maxLengthError(rule.maxLength);
  if (rule.format === 'email' && !/^[^\s@]+@[^\s@]+$/.test(text)) return emailError();
  return undefined;
}

function numberIssue(
  value: unknown,
  rule: NumberBodyRule,
): ValidationError.WithoutFieldTree | undefined {
  if (typeof value !== 'number' || Number.isNaN(value)) return undefined;
  if (rule.minimum !== undefined && value < rule.minimum) return minError(rule.minimum);
  if (rule.maximum !== undefined && value > rule.maximum) return maxError(rule.maximum);
  return undefined;
}

/** A schema path is the proxy Signal Forms hands to the schema function, one per field. */
function isSchemaPath(value: unknown): value is ChildPath {
  return (typeof value === 'object' || typeof value === 'function') && value !== null;
}
