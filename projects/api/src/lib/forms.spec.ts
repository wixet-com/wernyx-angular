import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { email, form, max, maxLength, required, submit } from '@angular/forms/signals';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiError, parseErrorBody } from './api-error';
import {
  changedValues,
  fieldIssueKey,
  fieldIssueText,
  fieldPath,
  serverErrors,
  type ServerValidationError,
} from './forms';
import { apiErrorKey, apiIssueKey } from './messages';

const validation = new ApiError(422, {
  code: 'validation_error',
  message: 'Invalid input',
  errors: {
    name: [{ code: 'length', message: 'Invalid length' }],
    'tags[1].label': [{ code: 'length', message: 'Invalid length' }],
    __all__: [{ code: 'dates', message: 'End before start' }],
  },
});

describe('server errors in Signal Forms', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('reads paths with objects and arrays', () => {
    expect(fieldPath('children[0].name')).toEqual(['children', 0, 'name']);
    expect(fieldPath('a.b')).toEqual(['a', 'b']);
    expect(fieldPath('bad]')).toEqual([]);
  });

  it('shows each problem on its field and unknown ones on the root', async () => {
    const model = signal({ name: 'x', tags: [{ label: 'a' }, { label: 'b' }] });
    const f = TestBed.runInInjectionContext(() => form(model));
    const ok = await TestBed.runInInjectionContext(() =>
      submit(f, async () =>
        serverErrors(f, validation, { issueMessage: (issue) => `t:${issue.code}` }),
      ),
    );
    expect(ok).toBe(false);
    expect(f.name().errors()).toEqual([
      expect.objectContaining({ kind: 'server', code: 'length', message: 't:length' }),
    ]);
    expect(f.tags[1].label().errors()).toEqual([expect.objectContaining({ code: 'length' })]);
    expect(f().errors()).toEqual([expect.objectContaining({ code: 'dates', message: 't:dates' })]);
  });

  it('a conflict goes to the root with its code', () => {
    const f = TestBed.runInInjectionContext(() => form(signal({ email: '' })));
    const conflict = new ApiError(409, { code: 'email_taken', message: 'Taken' });
    expect(serverErrors(f, conflict)).toEqual([
      { kind: 'server', code: 'email_taken', message: 'Taken' },
    ]);
  });

  it('anything that is not an ApiError is rethrown', () => {
    const f = TestBed.runInInjectionContext(() => form(signal({ email: '' })));
    const bug = new TypeError('programming bug');
    expect(() => serverErrors(f, bug)).toThrow(bug);
  });
});

describe('error text keys', () => {
  it('uses the common code, the declared app code or the generic one', () => {
    expect(apiErrorKey(new ApiError(404, { code: 'not_found', message: '' }))).toBe(
      'api.errors.not_found',
    );
    expect(
      apiErrorKey(new ApiError(409, { code: 'email_taken', message: '' }), ['email_taken']),
    ).toBe('api.errors.email_taken');
    expect(apiErrorKey(new ApiError(409, { code: 'other', message: '' }))).toBe(
      'api.errors.generic',
    );
    expect(apiErrorKey(new Error('x'))).toBe('api.errors.generic');
    expect(apiIssueKey('length')).toBe('api.issues.length');
    expect(apiIssueKey('non_control_character')).toBe('api.issues.non_control_character');
    expect(apiIssueKey('custom')).toBeNull();
    expect(apiIssueKey('dates', ['dates'])).toBe('api.issues.dates');
  });
});

describe('field error texts', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('gives the common key for the Angular validators an app may add', () => {
    const model = signal({ name: '', email: 'no', stock: 11 });
    const f = TestBed.runInInjectionContext(() =>
      form(model, (path) => {
        required(path.name);
        maxLength(path.name, 5);
        email(path.email);
        max(path.stock, 10);
      }),
    );
    const key = (errors: ReturnType<ReturnType<typeof f.name>['errors']>) =>
      errors.map(fieldIssueKey);
    expect(key(f.name().errors())).toEqual(['api.issues.required']);
    expect(key(f.email().errors())).toEqual(['api.issues.email']);
    expect(key(f.stock().errors())).toEqual(['api.issues.range']);
    model.set({ name: 'toolong', email: 'a@b.es', stock: 1 });
    expect(key(f.name().errors())).toEqual(['api.issues.length']);
  });

  it('gives the key for server problems and null if there is no common text', async () => {
    const model = signal({ name: 'x', tags: [{ label: 'a' }, { label: 'b' }] });
    const f = TestBed.runInInjectionContext(() => form(model));
    await TestBed.runInInjectionContext(() => submit(f, async () => serverErrors(f, validation)));
    expect(f.name().errors().map(fieldIssueKey)).toEqual(['api.issues.length']);
    expect(f().errors().map(fieldIssueKey)).toEqual([null]);
  });
});

describe('PATCH bodies', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('keeps only the fields the user changed, blank ones included', () => {
    const model = signal({ name: 'Lamp', description: 'Desk lamp', stock: 3 });
    const f = TestBed.runInInjectionContext(() => form(model));
    expect(changedValues(f)).toEqual({});
    f.description().markAsDirty();
    model.update((value) => ({ ...value, description: '' }));
    expect(changedValues(f)).toEqual({ description: '' });
  });
});

describe('field issue texts', () => {
  const dates: ServerValidationError = {
    kind: 'server',
    code: 'dates',
    message: 'End before start',
  };

  it("translates the app's own issue codes only when they are declared", () => {
    expect(fieldIssueText(dates)).toBeNull();
    expect(fieldIssueText(dates, { issueCodes: ['dates'] })).toEqual({ key: 'api.issues.dates' });
    const length: ServerValidationError = {
      kind: 'server',
      code: 'length',
      message: 'Invalid length',
    };
    expect(fieldIssueText(length)).toEqual({ key: 'api.issues.length' });
  });
});

describe('server limits', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('keeps only the known numeric params of an issue', () => {
    const body = parseErrorBody({
      code: 'validation_error',
      message: 'Invalid input',
      errors: {
        name: [
          {
            code: 'length',
            message: 'Invalid length',
            params: { min: 1, max: 100, value: 'secret', other: '2' },
          },
        ],
        email: [{ code: 'email', message: 'Invalid email address', params: 'nope' }],
      },
    });
    expect(body?.errors).toEqual({
      name: [{ code: 'length', message: 'Invalid length', params: { min: 1, max: 100 } }],
      email: [{ code: 'email', message: 'Invalid email address' }],
    });
  });

  it('says the bound the value broke, from the params and the field value', async () => {
    const model = signal({ name: 'x'.repeat(101), code: 'ab', tags: ['a'], quantity: 0, ratio: 5 });
    const f = TestBed.runInInjectionContext(() => form(model));
    const error = new ApiError(422, {
      code: 'validation_error',
      message: 'Invalid input',
      errors: {
        name: [{ code: 'length', message: 'Invalid length', params: { min: 1, max: 100 } }],
        code: [{ code: 'length', message: 'Invalid length', params: { min: 3, max: 10 } }],
        tags: [{ code: 'length', message: 'Invalid length', params: { min: 2 } }],
        quantity: [{ code: 'range', message: 'Out of range', params: { min: 1, max: 10 } }],
        ratio: [{ code: 'range', message: 'Out of range', params: { exclusive_max: 1 } }],
      },
    });
    await TestBed.runInInjectionContext(() => submit(f, async () => serverErrors(f, error)));
    const text = (field: { (): { errors(): readonly ValidationErrorLike[] } }) =>
      fieldIssueText(field().errors()[0]!);
    expect(text(f.name)).toEqual({ key: 'api.limits.maxLength', params: { max: 100 } });
    expect(text(f.code)).toEqual({ key: 'api.limits.minLength', params: { min: 3 } });
    // The length of a list counts items: the generic text stays.
    expect(text(f.tags)).toEqual({ key: 'api.issues.length' });
    expect(text(f.quantity)).toEqual({ key: 'api.limits.min', params: { min: 1 } });
    expect(text(f.ratio)).toEqual({ key: 'api.limits.lessThan', params: { max: 1 } });
  });
});

type ValidationErrorLike = Parameters<typeof fieldIssueText>[0];
