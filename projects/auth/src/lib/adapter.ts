/*
 * Contract between `WxAuthSession` and an identity provider. The adapter only translates calls: it keeps no
 * state, does not decide when to refresh and never throws (it returns `{ ok: false, error }`). Everything
 * else (session in signals, token cache, user change, late 401s) lives only once in `WxAuthSession`.
 *
 * For another provider (Cognito, Keycloak…) writing another adapter is enough.
 */

/** Session user, with what any provider can give. */
export interface AuthUser {
  /** Stable id in the provider (the token's `sub`). */
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly image?: string | null;
}

/** What the configured provider supports; the UI only offers that. */
export interface AuthCapabilities {
  readonly signUp: boolean;
  readonly passwordReset: boolean;
}

/** Password policy the UI announces and checks before submitting. */
export interface PasswordPolicy {
  readonly normalization: 'NFKC';
  readonly min: number;
  readonly max: number;
  readonly count: 'codepoints';
}

export interface AuthIssue {
  readonly path: readonly string[];
  readonly message: string;
}

/**
 * Error of a step, ready for the UI. `code` is stable and picks the translated text
 * (`invalid_credentials`, `rate_limited`, `network_error`, `unsupported_step`…).
 */
export interface AuthError {
  readonly code: string;
  readonly message: string;
  /** Seconds worth waiting (with `rate_limited`). */
  readonly retryAfter?: number;
  readonly issues?: readonly AuthIssue[];
}

/** Next screen after a step. */
export type AuthStep =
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

export type AdapterResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: AuthError };

/** Token for the API and when it expires (milliseconds since epoch). */
export interface AccessToken {
  readonly token: string;
  readonly expiresAt: number;
  /**
   * Whose token it is (the JWT `sub`), comparable with `AuthUser.id`. Adapters whose session is shared
   * between tabs (a cookie) should fill it: if another tab signed in as someone else, the token belongs
   * to that user, and `WxAuthSession` changes identity instead of using it under the previous one.
   */
  readonly subject?: string;
}

export interface AuthAdapter {
  readonly capabilities: AuthCapabilities;
  readonly passwordPolicy: PasswordPolicy | null;
  /** Current session according to the provider, or null if there is none. */
  session(): Promise<AdapterResult<AuthUser | null>>;
  /** Access token for the API, or null if there is no session. */
  accessToken(): Promise<AdapterResult<AccessToken | null>>;
  signIn(input: {
    readonly email: string;
    readonly password: string;
  }): Promise<AdapterResult<AuthStep>>;
  signUp(input: {
    readonly email: string;
    readonly password: string;
  }): Promise<AdapterResult<AuthStep>>;
  signOut(): Promise<AdapterResult<void>>;
  confirmSignUp?(input: {
    readonly email: string;
    readonly code: string;
  }): Promise<AdapterResult<AuthStep>>;
  respond?(
    input: { readonly code: string } | { readonly newPassword: string },
  ): Promise<AdapterResult<AuthStep>>;
  forgotPassword?(input: { readonly email: string }): Promise<AdapterResult<AuthStep>>;
  resetPassword?(input: {
    readonly email: string;
    readonly code: string;
    readonly password: string;
  }): Promise<AdapterResult<AuthStep>>;
}

export const authFailure = (
  code: string,
  message: string,
  extra: Omit<AuthError, 'code' | 'message'> = {},
) => ({ ok: false, error: { code, message, ...extra } }) as const;

/** Reads `exp` from a JWT without verifying it (the API verifies it): only used to know when to refresh it. */
export function jwtExpiry(token: string): number | null {
  const exp = jwtClaim(token, 'exp');
  return typeof exp === 'number' && Number.isFinite(exp) ? exp * 1000 : null;
}

/** Reads `sub` from a JWT without verifying it: only used to notice that the session changed user. */
export function jwtSubject(token: string): string | null {
  const sub = jwtClaim(token, 'sub');
  return typeof sub === 'string' && sub !== '' ? sub : null;
}

function jwtClaim(token: string, name: string): unknown {
  const payload = token.split('.')[1];
  if (!payload) return undefined;
  try {
    const json = atob(
      payload
        .replace(/-/g, '+')
        .replace(/_/g, '/')
        .padEnd(Math.ceil(payload.length / 4) * 4, '='),
    );
    const claims: unknown = JSON.parse(json);
    return typeof claims === 'object' && claims !== null ? Reflect.get(claims, name) : undefined;
  } catch {
    return undefined;
  }
}
