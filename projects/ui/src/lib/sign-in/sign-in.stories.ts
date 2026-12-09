import { signal } from '@angular/core';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxAuthLayout } from '../auth-layout/auth-layout';
import { WX_AUTH, type WxAuth, type WxAuthOperation, type WxAuthResult } from './auth-port';
import { WxSignIn } from './sign-in';

/*
 * Fake port to walk through every screen without a server:
 *  - password "mfa"          → asks for an MFA code (any 6-digit code works except 000000)
 *  - password "temporary"    → asks for a new password
 *  - password "secret"       → signs in
 *  - anything else           → "Incorrect email or password"
 */
const wait = () => new Promise((resolve) => setTimeout(resolve, 400));
const ok = (step: Extract<WxAuthResult, { ok: true }>['step']): WxAuthResult => ({
  ok: true,
  step,
});
const fail = (code: string, message = ''): WxAuthResult => ({
  ok: false,
  error: { code, message },
});

function demoAuth(capabilities = { signUp: true, passwordReset: true }): WxAuth {
  return {
    capabilities: signal(capabilities),
    passwordPolicy: signal({ normalization: 'NFKC', min: 15, max: 128, count: 'codepoints' }),
    contractReady: signal(true),
    validate(_operation: WxAuthOperation) {
      return [];
    },
    async signIn({ password }) {
      await wait();
      if (password === 'mfa') return ok({ step: 'mfa', method: 'totp' });
      if (password === 'temporary') return ok({ step: 'new_password' });
      return password === 'secret' ? ok({ step: 'signed_in' }) : fail('invalid_credentials');
    },
    async signUp() {
      await wait();
      return ok({ step: 'confirm_sign_up', destination: 'a***@example.com' });
    },
    async confirmSignUp() {
      await wait();
      return ok({ step: 'sign_in' });
    },
    async respond(input) {
      await wait();
      if ('code' in input)
        return input.code === '000000' ? fail('invalid_code') : ok({ step: 'signed_in' });
      return input.newPassword.length < 12
        ? fail('password_policy', 'The password must have at least 12 characters')
        : ok({ step: 'signed_in' });
    },
    async forgotPassword() {
      await wait();
      return ok({ step: 'reset_code_sent' });
    },
    async resetPassword() {
      await wait();
      return ok({ step: 'sign_in' });
    },
  };
}

const meta: Meta<WxSignIn> = {
  title: 'UI/Sign in',
  component: WxSignIn,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    applicationConfig({ providers: [{ provide: WX_AUTH, useFactory: () => demoAuth() }] }),
  ],
};
export default meta;

type Story = StoryObj<WxSignIn>;

/** Inside wx-auth-layout, as in an app. Try the passwords "secret", "mfa" and "temporary". */
export const InAuthLayout: Story = {
  render: () => ({
    moduleMetadata: { imports: [WxAuthLayout] },
    template: `
      <wx-auth-layout product="console" headline="AI services for your product, managed from a single place.">
        <wx-sign-in />
        <ng-container wxAuthFooter>© Wixet · Secure sign-in</ng-container>
      </wx-auth-layout>
    `,
  }),
};

/** Provider without sign-up or recovery (e.g. Cognito with sign-ups closed): those links do not appear. */
export const WithoutSignUp: Story = {
  decorators: [
    applicationConfig({
      providers: [
        { provide: WX_AUTH, useFactory: () => demoAuth({ signUp: false, passwordReset: false }) },
      ],
    }),
  ],
  render: () => ({ template: `<div class="mx-auto max-w-sm p-8"><wx-sign-in /></div>` }),
};
