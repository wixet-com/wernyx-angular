import type { FieldTree, ValidationError } from '@angular/forms/signals';
import {
  isApiError,
  type ApiError,
  type ApiIssueParams,
  type ApiValidationIssue,
} from './api-error';
import { apiIssueKey, type ApiIssueCode, type ApiLimitKind } from './messages';

/** Server error for Signal Forms. `code` is the stable wx-api one (`length`, `email_taken`…). */
export interface ServerValidationError extends ValidationError.WithOptionalFieldTree {
  readonly kind: 'server';
  readonly code: string;
  /** The limits of a `length` or `range` issue, when the server sent them. */
  readonly params?: ApiIssueParams;
}

export interface ServerErrorsOptions {
  /** Text for a field problem. By default, the server's `message` (English). */
  readonly issueMessage?: (issue: ApiValidationIssue, path: string) => string;
  /** Text for an error that is not tied to a field (409, 404…). By default, the server's `message`. */
  readonly errorMessage?: (error: ApiError) => string;
}

/**
 * Translates a mutation error into the result of Signal Forms `submit()`: each problem of a
 * `422 validation_error` is shown on its field (`name`, `child.name`, `children[0].name`) and the rest
 * (conflicts, `not_found`…) stays on the root form. Anything that is not an `ApiError` is rethrown.
 *
 *   submit(this.form, async () => {
 *     try { await this.create.mutateAsync({ data: this.model() }); return undefined; }
 *     catch (error) { return serverErrors(this.form, error, { issueMessage, errorMessage }); }
 *   });
 */
export function serverErrors<T>(
  form: FieldTree<T>,
  error: unknown,
  options: ServerErrorsOptions = {},
): ServerValidationError[] {
  if (!isApiError(error)) throw error;
  if (!error.errors || Object.keys(error.errors).length === 0) {
    return [
      { kind: 'server', code: error.code, message: options.errorMessage?.(error) ?? error.message },
    ];
  }
  const result: ServerValidationError[] = [];
  for (const [path, issues] of Object.entries(error.errors)) {
    const target = fieldAt(form, path);
    for (const issue of issues) {
      result.push({
        kind: 'server',
        code: issue.code,
        message: options.issueMessage?.(issue, path) ?? issue.message,
        ...(issue.params ? { params: issue.params } : {}),
        // A field the form does not have (cross-field rule, unknown path) goes to the root.
        fieldTree: target ?? form,
      });
    }
  }
  return result;
}

/**
 * Body of a wx-api `PATCH`: only the top-level fields the user changed (`dirty`). A field left out keeps
 * its value on the server, and wx-api rejects `null` with `422`, so "no change" is never sent as `null`.
 * A changed field that is now blank is sent as is: the server's `422` then shows on that field instead of
 * the change being lost silently. `{}` means nothing changed.
 *
 *   const data = changedValues(this.form);
 *   if (Object.keys(data).length) await this.update.mutateAsync({ id, data });
 */
export function changedValues<T extends object>(form: FieldTree<T>): Partial<T> {
  const value = form().value();
  const changed: Partial<T> = {};
  for (const key of Object.keys(value) as (keyof T & string)[]) {
    const field: unknown = Reflect.get(form, key);
    if (isFieldTree(field) && field().dirty()) changed[key] = value[key];
  }
  return changed;
}

/** Segments of a wx-api path: `children[0].name` → `['children', 0, 'name']`. */
export function fieldPath(path: string): (string | number)[] {
  const segments: (string | number)[] = [];
  for (const part of path.split('.')) {
    const match = /^([^[\]]*)((?:\[\d+\])*)$/.exec(part);
    if (!match) return [];
    if (match[1]) segments.push(match[1]);
    for (const index of match[2].matchAll(/\[(\d+)\]/g)) segments.push(Number(index[1]));
  }
  return segments;
}

function fieldAt(form: FieldTree<unknown>, path: string): FieldTree<unknown> | null {
  const segments = fieldPath(path);
  if (segments.length === 0) return null;
  let node: unknown = form;
  for (const segment of segments) {
    // A FieldTree is a function with the subfields as properties (array indexes too).
    if (typeof node !== 'function') return null;
    node = Reflect.get(node, segment);
  }
  return isFieldTree(node) ? node : null;
}

function isFieldTree(value: unknown): value is FieldTree<unknown> {
  return typeof value === 'function';
}

/**
 * Text key for a field error, whether it comes from the server (`serverErrors`) or from an Angular
 * validator (`required`, `minLength`…). null if there is no common text: the app then shows a generic one
 * in the user's language (`api.issues.invalid_value`), never the server's `message`, which is always
 * English. `fieldIssueText` also takes the app's own issue codes and says the limits.
 *
 *   const key = fieldIssueKey(error);
 *   return key ? i18n.t(key) : error.message;
 */
export function fieldIssueKey(error: ValidationError): `api.issues.${ApiIssueCode}` | null {
  if (isServerError(error)) return apiIssueKey(error.code);
  if (error.kind === 'required') return 'api.issues.required';
  if (error.kind === 'email') return 'api.issues.email';
  if (error.kind === 'minLength' || error.kind === 'maxLength') return 'api.issues.length';
  if (error.kind === 'min' || error.kind === 'max') return 'api.issues.range';
  return null;
}

function isServerError(error: ValidationError): error is ServerValidationError {
  return error.kind === 'server' && 'code' in error && typeof error.code === 'string';
}

export interface FieldIssueTextOptions<Extra extends string> {
  /** The app's own issue codes (a custom validator in the API), with their texts in `api.issues`. */
  readonly issueCodes?: readonly Extra[];
}

/** Text of a field error: a message key and, for a known limit, its parameters. */
export interface FieldIssueText<Extra extends string = never> {
  readonly key: `api.issues.${ApiIssueCode | Extra}` | `api.limits.${ApiLimitKind}`;
  readonly params?: Readonly<Record<string, number>>;
}

/**
 * Like `fieldIssueKey`, but a length or range error also says the limit ("At most 100 characters."):
 * an Angular one (`bodyRules`, `maxLength()`…) or a server `length`/`range` issue with `params`. For the
 * server's, the field's value tells which bound was broken; the length of a list keeps the generic text.
 *
 *   const text = fieldIssueText(error);                          // or (error, { issueCodes: ['dates'] })
 *   return text ? i18n.t(text.key, text.params) : error.message;
 */
export function fieldIssueText<const Extra extends string = never>(
  error: ValidationError,
  options: FieldIssueTextOptions<Extra> = {},
): FieldIssueText<Extra> | null {
  if (error.kind === 'minLength' && 'minLength' in error && typeof error.minLength === 'number') {
    return { key: 'api.limits.minLength', params: { min: error.minLength } };
  }
  if (error.kind === 'maxLength' && 'maxLength' in error && typeof error.maxLength === 'number') {
    return { key: 'api.limits.maxLength', params: { max: error.maxLength } };
  }
  if (error.kind === 'min' && 'min' in error && typeof error.min === 'number') {
    return { key: 'api.limits.min', params: { min: error.min } };
  }
  if (error.kind === 'max' && 'max' in error && typeof error.max === 'number') {
    return { key: 'api.limits.max', params: { max: error.max } };
  }
  if (isServerError(error)) {
    const limit = error.params
      ? serverLimitText(error.code, error.params, fieldValue(error))
      : null;
    if (limit) return limit;
    const key = apiIssueKey(error.code, options.issueCodes);
    return key ? { key } : null;
  }
  const key = fieldIssueKey(error);
  return key ? { key } : null;
}

function fieldValue(error: ServerValidationError): unknown {
  const field: unknown = error.fieldTree;
  return isFieldTree(field) ? field().value() : undefined;
}

/** Text of a server `length` or `range` issue from its `params`, or null to keep the generic one. */
function serverLimitText(
  code: string,
  params: ApiIssueParams,
  value: unknown,
): FieldIssueText | null {
  const { min, max } = params;
  if (code === 'length') {
    if (Array.isArray(value)) return null; // A list counts items, not characters.
    if (params.equal !== undefined)
      return { key: 'api.limits.lengthEqual', params: { equal: params.equal } };
    const length = typeof value === 'string' ? [...value.trim()].length : undefined;
    if (
      max !== undefined &&
      (min === undefined || min <= 1 || (length !== undefined && length > max))
    ) {
      return { key: 'api.limits.maxLength', params: { max } };
    }
    if (min !== undefined && (max === undefined || (length !== undefined && length < min))) {
      return { key: 'api.limits.minLength', params: { min } };
    }
    return min !== undefined && max !== undefined
      ? { key: 'api.limits.lengthBetween', params: { min, max } }
      : null;
  }
  if (code === 'range') {
    const number = typeof value === 'number' ? value : undefined;
    if (min !== undefined && max !== undefined) {
      if (number !== undefined && number < min) return { key: 'api.limits.min', params: { min } };
      if (number !== undefined && number > max) return { key: 'api.limits.max', params: { max } };
      return { key: 'api.limits.between', params: { min, max } };
    }
    if (min !== undefined) return { key: 'api.limits.min', params: { min } };
    if (max !== undefined) return { key: 'api.limits.max', params: { max } };
    if (params.exclusive_min !== undefined)
      return { key: 'api.limits.greaterThan', params: { min: params.exclusive_min } };
    if (params.exclusive_max !== undefined)
      return { key: 'api.limits.lessThan', params: { max: params.exclusive_max } };
  }
  return null;
}
