import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { afterEach, describe, expect, it } from 'vitest';
import { bodyRules, type BodyRules } from './body-rules';
import { fieldIssueText } from './forms';

interface CreateBody {
  name: string;
  email: string;
  quantity: number;
  active: boolean;
}

const createRules: BodyRules<CreateBody> = {
  name: { type: 'string', required: true, minLength: 1, maxLength: 5 },
  email: { type: 'string', format: 'email' },
  quantity: { type: 'integer', minimum: 1, maximum: 10 },
  active: { type: 'boolean' },
};

function make(value: CreateBody, rules: BodyRules<CreateBody> = createRules) {
  const model = signal(value);
  const f = TestBed.runInInjectionContext(() => form(model, (path) => bodyRules(path, rules)));
  const kinds = (field: keyof CreateBody) =>
    f[field]()
      .errors()
      .map((error) => error.kind);
  return { model, f, kinds };
}

describe('bodyRules', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('accepts a valid body (false is a value, not an empty one)', () => {
    const { f } = make({ name: 'Lamp', email: 'a@b.c', quantity: 3, active: false });
    expect(f().valid()).toBe(true);
  });

  it('a required string cannot be empty or blank, and is marked as required', () => {
    const { model, f, kinds } = make({ name: '', email: '', quantity: 1, active: true });
    expect(kinds('name')).toEqual(['required']);
    expect(f.name().required()).toBe(true);
    model.update((value) => ({ ...value, name: '   ' }));
    expect(kinds('name')).toEqual(['required']);
    // An optional string without minLength may stay empty.
    expect(kinds('email')).toEqual([]);
  });

  it('measures length after trimming, in characters (never stricter than the server)', () => {
    const { model, kinds } = make({ name: '  Lamps  ', email: '', quantity: 1, active: true });
    expect(kinds('name')).toEqual([]);
    model.update((value) => ({ ...value, name: '😀😀😀😀😀' })); // 5 characters, 10 UTF-16 units.
    expect(kinds('name')).toEqual([]);
    model.update((value) => ({ ...value, name: 'Lamps!' }));
    expect(kinds('name')).toEqual(['maxLength']);
  });

  it('checks the email shape and the numeric range', () => {
    const { model, kinds } = make({
      name: 'Lamp',
      email: 'not-an-email',
      quantity: 0,
      active: true,
    });
    expect(kinds('email')).toEqual(['email']);
    expect(kinds('quantity')).toEqual(['min']);
    model.update((value) => ({ ...value, quantity: 11 }));
    expect(kinds('quantity')).toEqual(['max']);
  });

  it('an optional field with minLength >= 1 (a PATCH body) cannot be blank either', () => {
    const patch: BodyRules<Partial<CreateBody>> = {
      ...createRules,
      name: { type: 'string', minLength: 1, maxLength: 5 },
    };
    const { kinds } = make({ name: ' ', email: '', quantity: 1, active: true }, patch);
    expect(kinds('name')).toEqual(['required']);
  });

  it('a rule of the wrong kind, or a missing field, does not compile', () => {
    // @ts-expect-error `quantity` is a number: a string rule does not fit.
    const wrong: BodyRules<CreateBody> = { ...createRules, quantity: { type: 'string' } };
    // @ts-expect-error `active` is missing.
    const missing: BodyRules<CreateBody> = {
      name: createRules.name,
      email: createRules.email,
      quantity: createRules.quantity,
    };
    expect([wrong, missing]).toHaveLength(2);
  });

  it('error texts say the limit the browser checked', () => {
    const { f } = make({ name: 'Lamps!', email: '', quantity: 0, active: true });
    expect(fieldIssueText(f.name().errors()[0]!)).toEqual({
      key: 'api.limits.maxLength',
      params: { max: 5 },
    });
    expect(fieldIssueText(f.quantity().errors()[0]!)).toEqual({
      key: 'api.limits.min',
      params: { min: 1 },
    });
    expect(fieldIssueText({ kind: 'required' })).toEqual({ key: 'api.issues.required' });
  });
});
