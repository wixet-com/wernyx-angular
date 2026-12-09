import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { I18n } from '../i18n/i18n';
import {
  WX_AUTH,
  type WxAuth,
  type WxAuthOperation,
  type WxAuthResult,
  type WxAuthStep,
} from './auth-port';
import { WxSignIn } from './sign-in';

@Component({
  imports: [WxSignIn],
  template: `<wx-sign-in (signedIn)="signedIn = signedIn + 1" />`,
})
class SignInHarness {
  signedIn = 0;
}

type Call = { method: string; input: unknown };

/** Fake port: replies whatever `next` says and records each call. */
function fakeAuth() {
  const calls: Call[] = [];
  const replies: WxAuthResult[] = [];
  const validationReplies: { path: string[]; message: string }[][] = [];
  const capabilities = signal({ signUp: true, passwordReset: true });
  const passwordPolicy = signal({
    normalization: 'NFKC' as const,
    min: 8,
    max: 128,
    count: 'codepoints' as const,
  });
  const contractReady = signal(true);
  const reply =
    (method: string) =>
    async (input: unknown): Promise<WxAuthResult> => {
      calls.push({ method, input });
      return replies.shift() ?? { ok: false, error: { code: 'no_reply', message: '' } };
    };
  const auth: WxAuth = {
    capabilities,
    passwordPolicy,
    contractReady,
    validate(_operation: WxAuthOperation) {
      return validationReplies.shift() ?? [];
    },
    signIn: reply('signIn'),
    signUp: reply('signUp'),
    confirmSignUp: reply('confirmSignUp'),
    respond: reply('respond'),
    forgotPassword: reply('forgotPassword'),
    resetPassword: reply('resetPassword'),
  };
  return {
    auth,
    calls,
    capabilities,
    passwordPolicy,
    contractReady,
    next: (step: WxAuthStep) => replies.push({ ok: true, step }),
    fail: (code: string, message = '', issues?: { path: string[]; message: string }[]) =>
      replies.push({ ok: false, error: { code, message, ...(issues ? { issues } : {}) } }),
    invalid: (...issues: { path: string[]; message: string }[]) => validationReplies.push(issues),
  };
}

describe('WxSignIn', () => {
  let fake: ReturnType<typeof fakeAuth>;

  beforeEach(() => {
    fake = fakeAuth();
    TestBed.configureTestingModule({ providers: [{ provide: WX_AUTH, useValue: fake.auth }] });
    TestBed.inject(I18n).setLocale('en');
  });

  async function render() {
    const fixture = TestBed.createComponent(SignInHarness);
    fixture.detectChanges();
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const input = (autocomplete: string) => {
      const element = root.querySelector<HTMLInputElement>(`input[autocomplete="${autocomplete}"]`);
      if (!element) throw new Error(`No field ${autocomplete}`);
      return element;
    };
    const type = (autocomplete: string, value: string) => {
      const element = input(autocomplete);
      element.value = value;
      element.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
      root.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await settle();
    };
    const click = async (text: string) => {
      const button = [...root.querySelectorAll<HTMLButtonElement>('button[type="button"]')].find(
        (candidate) => candidate.textContent?.trim() === text,
      );
      if (!button) throw new Error(`No button ${text}`);
      button.click();
      await settle();
    };
    const text = () => root.textContent?.replace(/\s+/g, ' ') ?? '';
    const heading = () => root.querySelector('h1')?.textContent?.trim();
    const alert = () => root.querySelector('[role="alert"]')?.textContent?.trim();
    return { fixture, root, input, type, submit, click, text, heading, alert, settle };
  }

  it('signs in with email and password and emits (signedIn)', async () => {
    const view = await render();
    expect(view.heading()).toBe('Sign in');
    expect(view.input('username').type).toBe('email');
    expect(view.input('current-password').type).toBe('password');

    view.type('username', ' ana@example.com ');
    view.type('current-password', 'secret');
    fake.next({ step: 'signed_in' });
    await view.submit();

    expect(fake.calls).toEqual([
      { method: 'signIn', input: { email: 'ana@example.com', password: 'secret' } },
    ]);
    expect(view.fixture.componentInstance.signedIn).toBe(1);
  });

  it('validates in the browser before calling: nothing is sent with empty fields', async () => {
    const view = await render();
    fake.invalid(
      { path: ['email'], message: 'Enter a valid email.' },
      { path: ['password'], message: 'This field is required.' },
    );
    await view.submit();
    expect(fake.calls).toEqual([]);
    expect(view.input('username').getAttribute('aria-invalid')).toBe('true');
    expect(view.text()).toContain('This field is required.');
  });

  it('blocks a Zod validation without a field path and shows a translated error', async () => {
    const view = await render();
    view.type('username', 'ana@example.com');
    view.type('current-password', 'secret');
    fake.invalid({ path: [], message: 'invalid_union' });
    await view.submit();
    expect(fake.calls).toEqual([]);
    expect(view.alert()).toBe('Check the details and try again.');
  });

  it('waits for the port to receive the contract before validating or sending', async () => {
    const view = await render();
    fake.contractReady.set(false);
    view.type('username', 'ana@example.com');
    view.type('current-password', 'secret');
    await view.submit();
    expect(fake.calls).toEqual([]);
    expect(view.alert()).toBe(
      'The sign-in configuration is not ready yet. Please try again shortly.',
    );
  });

  it('wrong credentials: generic notice and the password is cleared', async () => {
    const view = await render();
    view.type('username', 'ana@example.com');
    view.type('current-password', 'wrong');
    fake.fail('invalid_credentials', 'Wrong email or password');
    await view.submit();

    expect(view.alert()).toBe('Incorrect email or password.');
    expect(view.input('current-password').value).toBe('');
    expect(view.input('username').value).toBe('ana@example.com');
    expect(view.fixture.componentInstance.signedIn).toBe(0);
  });

  it('MFA: asks for the code with one-time-code and sends it as the step response', async () => {
    const view = await render();
    view.type('username', 'ana@example.com');
    view.type('current-password', 'secret');
    fake.next({ step: 'mfa', method: 'totp' });
    await view.submit();

    expect(view.heading()).toBe('Two-step verification');
    expect(view.text()).toContain('authenticator app');
    expect(view.root.querySelector('input[type="password"]')).toBeNull();

    view.type('one-time-code', '12345');
    fake.invalid({ path: ['code'], message: 'Enter the code you received (digits only).' });
    await view.submit();
    expect(view.text()).toContain('digits only');

    fake.fail('invalid_code');
    view.type('one-time-code', '123456');
    await view.submit();
    expect(view.alert()).toBe('Incorrect or expired code.');

    fake.next({ step: 'signed_in' });
    view.type('one-time-code', '654321');
    await view.submit();
    expect(fake.calls.slice(1)).toEqual([
      { method: 'respond', input: { code: '123456' } },
      { method: 'respond', input: { code: '654321' } },
    ]);
    expect(view.fixture.componentInstance.signedIn).toBe(1);
  });

  it('sign-up → confirm → back to sign in with a notice and the email already filled in', async () => {
    const view = await render();
    await view.click('Create one');
    expect(view.heading()).toBe('Create an account');
    view.type('username', 'eva@example.com');
    view.type('new-password', 'short');
    fake.invalid({ path: ['password'], message: 'At least 8 characters.' });
    await view.submit();
    expect(fake.calls).toEqual([]);
    expect(view.text()).toContain('Between 8 and 128 characters.');

    view.type('new-password', 'long enough password');
    fake.next({ step: 'confirm_sign_up', destination: 'e***@example.com' });
    await view.submit();
    expect(view.heading()).toBe('Confirm your email');
    expect(view.text()).toContain('We sent a code to e***@example.com.');

    view.type('one-time-code', '123456');
    fake.next({ step: 'sign_in' });
    await view.submit();
    expect(fake.calls[1]).toEqual({
      method: 'confirmSignUp',
      input: { email: 'eva@example.com', code: '123456' },
    });
    expect(view.heading()).toBe('Sign in');
    expect(view.text()).toContain('Account confirmed. You can sign in now.');
    expect(view.input('username').value).toBe('eva@example.com');
    expect(view.input('current-password').value).toBe('');
  });

  it('password recovery: code + new password; the provider policy is shown as is', async () => {
    const view = await render();
    await view.click('Forgot your password?');
    view.type('username', 'ana@example.com');
    fake.next({ step: 'reset_code_sent' });
    await view.submit();
    expect(view.heading()).toBe('Choose a new password');
    expect(view.text()).toContain('We sent you a code.');

    view.type('one-time-code', '123456');
    view.type('new-password', 'new password');
    fake.fail('password_policy', 'At least 15 characters');
    await view.submit();
    expect(view.alert()).toBe('At least 15 characters');

    view.type('new-password', 'new long password');
    fake.next({ step: 'sign_in' });
    await view.submit();
    expect(fake.calls.at(-1)).toEqual({
      method: 'resetPassword',
      input: { email: 'ana@example.com', code: '123456', password: 'new long password' },
    });
    expect(view.text()).toContain('Password changed. Sign in with the new one.');
  });

  it('forced new password: shows the provider hint', async () => {
    const view = await render();
    view.type('username', 'ana@example.com');
    view.type('current-password', 'temporary');
    fake.next({ step: 'new_password', hint: 'Must include a number' });
    await view.submit();
    expect(view.text()).toContain('Must include a number');
    view.type('new-password', 'a password 1');
    fake.next({ step: 'signed_in' });
    await view.submit();
    expect(fake.calls.at(-1)).toEqual({
      method: 'respond',
      input: { newPassword: 'a password 1' },
    });
  });

  it('maps remote newPassword errors to the visible password field', async () => {
    const view = await render();
    view.type('username', 'ana@example.com');
    view.type('current-password', 'temporary');
    fake.next({ step: 'new_password' });
    await view.submit();
    view.type('new-password', 'a long enough password');
    fake.fail('validation_error', 'Invalid data', [
      { path: ['newPassword'], message: 'The password must meet the policy.' },
    ]);
    await view.submit();
    expect(view.input('new-password').getAttribute('aria-invalid')).toBe('true');
    expect(view.text()).toContain('The password must meet the policy.');
  });

  it('expired step: returns to the start with a notice', async () => {
    const view = await render();
    view.type('username', 'ana@example.com');
    view.type('current-password', 'secret');
    fake.next({ step: 'mfa', method: 'sms', destination: '+34 ***12' });
    await view.submit();
    expect(view.text()).toContain('We sent a code to +34 ***12.');
    view.type('one-time-code', '123456');
    fake.fail('flow_expired');
    await view.submit();
    expect(view.heading()).toBe('Sign in');
    expect(view.text()).toContain('That step has expired.');
  });

  it('only offers what the provider supports', async () => {
    fake.capabilities.set({ signUp: false, passwordReset: false });
    const view = await render();
    expect(view.text()).not.toContain('Create one');
    expect(view.text()).not.toContain('Forgot your password?');
  });

  it('unknown errors: generic text, never the server message', async () => {
    const view = await render();
    view.type('username', 'ana@example.com');
    view.type('current-password', 'secret');
    fake.fail('something_odd', 'internal detail');
    await view.submit();
    expect(view.alert()).toBe('Something went wrong. Please try again.');
  });
});
