import { InjectionToken, type Provider, type Signal } from '@angular/core';

/*
 * Authentication port of <wx-sign-in>. The library does not know @wernyx/auth nor
 * any provider: it describes what it needs and the app wires it. `WxAuthSession`
 * (from @wernyx/auth) already has this shape:
 *
 *   providers: [provideWxAuthSession(…), provideWxAuth(() => inject(WxAuthSession))]
 *
 * If the server contract changes and stops fitting, the app does not compile.
 */

export interface WxAuthCapabilities {
  readonly signUp: boolean;
  readonly passwordReset: boolean;
}

/** Next screen, as decided by the server. */
export type WxAuthStep =
  | { readonly step: 'signed_in' }
  | { readonly step: 'confirm_sign_up'; readonly destination?: string }
  | {
      readonly step: 'mfa';
      readonly method: 'totp' | 'sms' | 'email';
      readonly destination?: string;
    }
  | { readonly step: 'new_password'; readonly hint?: string }
  | { readonly step: 'sign_in' }
  | { readonly step: 'reset_code_sent'; readonly destination?: string };

export interface WxAuthError {
  /** Stable: selects the translated text. */
  readonly code: string;
  /** From the server; only shown when it is more specific than the generic text (password policy). */
  readonly message: string;
  readonly retryAfter?: number;
  readonly issues?: readonly { readonly path: readonly string[]; readonly message: string }[];
}

export type WxAuthOperation =
  | 'signIn'
  | 'signUp'
  | 'confirmSignUp'
  | 'challenge'
  | 'forgotPassword'
  | 'resetPassword';
export interface WxAuthIssue {
  readonly path: readonly string[];
  readonly message: string;
}
export interface WxPasswordPolicy {
  readonly normalization: 'NFKC';
  readonly min: number;
  readonly max: number;
  readonly count: 'codepoints';
}

export type WxAuthResult =
  | { readonly ok: true; readonly step: WxAuthStep }
  | { readonly ok: false; readonly error: WxAuthError };

export interface WxAuth {
  readonly capabilities: Signal<WxAuthCapabilities>;
  readonly passwordPolicy: Signal<WxPasswordPolicy | null>;
  readonly contractReady: Signal<boolean>;
  validate(operation: WxAuthOperation, input: unknown): readonly WxAuthIssue[];
  signIn(input: { email: string; password: string }): Promise<WxAuthResult>;
  signUp(input: { email: string; password: string }): Promise<WxAuthResult>;
  confirmSignUp(input: { email: string; code: string }): Promise<WxAuthResult>;
  /** MFA code or new password of a sign-in in progress. */
  respond(input: { code: string } | { newPassword: string }): Promise<WxAuthResult>;
  forgotPassword(input: { email: string }): Promise<WxAuthResult>;
  resetPassword(input: { email: string; code: string; password: string }): Promise<WxAuthResult>;
}

export const WX_AUTH = new InjectionToken<WxAuth>('WX_AUTH');

/** `factory` runs in an injection context: `provideWxAuth(() => inject(WxAuthSession))`. */
export function provideWxAuth(factory: () => WxAuth): Provider {
  return { provide: WX_AUTH, useFactory: factory };
}
