import { createAuthClient } from 'better-auth/client';
import { jwtClient } from 'better-auth/client/plugins';
import {
  authFailure,
  jwtExpiry,
  jwtSubject,
  type AccessToken,
  type AdapterResult,
  type AuthAdapter,
  type AuthCapabilities,
  type AuthError,
  type AuthStep,
  type AuthUser,
  type PasswordPolicy,
} from '@wernyx/auth';

/*
 * Better Auth adapter (email and password, `jwt` plugin).
 *
 * - The session is the HttpOnly cookie of the Better Auth server; the browser manages it and this
 *   library never reads it.
 * - The token for the API is the plugin's JWT (`GET /token`, EdDSA by default), which wx-api verifies
 *   with the JWKS. It only lives in memory, inside `WxAuthSession`.
 */

export interface BetterAuthAdapterOptions {
  /**
   * Full URL of the Better Auth handler as the browser sees it, e.g.
   * `${location.origin}/auth` behind a proxy, or `https://auth.example.com/api/auth`.
   */
  readonly baseURL: string;
  /**
   * Server password policy (`emailAndPassword.minPasswordLength`/`maxPasswordLength`).
   * Defaults to Better Auth's: 8 to 128.
   */
  readonly passwordPolicy?: { readonly min: number; readonly max: number };
  /** Open sign-up on the server. Defaults to true. */
  readonly signUp?: boolean;
  /** Better Auth requires `name` on sign-up; defaults to the local part of the email. */
  readonly signUpName?: (email: string) => string;
  /** Custom fetch (tests). */
  readonly fetch?: typeof fetch;
}

/** Failure returned by the Better Auth client. */
interface BetterAuthFailure {
  readonly code?: string;
  readonly message?: string;
  readonly status: number;
}

export function betterAuthAdapter(options: BetterAuthAdapterOptions): AuthAdapter {
  const retryAfter = new Map<string, number>();
  const client = createAuthClient({
    baseURL: options.baseURL,
    plugins: [jwtClient()],
    fetchOptions: {
      ...(options.fetch ? { customFetchImpl: options.fetch } : {}),
      // The Better Auth rate limit responds 429 with X-Retry-After; it is stored for the UI.
      onError: (context) => {
        const seconds = Number(context.response.headers.get('X-Retry-After'));
        if (Number.isFinite(seconds) && seconds > 0)
          retryAfter.set(context.request.url.toString(), seconds);
      },
    },
    sessionOptions: { refetchOnWindowFocus: false },
  });
  const capabilities: AuthCapabilities = Object.freeze({
    signUp: options.signUp ?? true,
    passwordReset: false,
  });
  const policy = options.passwordPolicy ?? { min: 8, max: 128 };
  const passwordPolicy: PasswordPolicy = Object.freeze({
    normalization: 'NFKC',
    min: policy.min,
    max: policy.max,
    count: 'codepoints',
  });
  const signUpName = options.signUpName ?? ((email: string) => email.split('@')[0] || email);

  const failure = (
    error: BetterAuthFailure | null | undefined,
    path: string,
  ): { ok: false; error: AuthError } => {
    const seconds = [...retryAfter.entries()].find(([url]) => url.includes(path))?.[1];
    retryAfter.clear();
    return { ok: false, error: mapError(error, seconds) };
  };

  return {
    capabilities,
    passwordPolicy,

    async session(): Promise<AdapterResult<AuthUser | null>> {
      const result = await guard(() => client.getSession());
      if (!result.ok) return result;
      if (result.value.error) return failure(result.value.error, '/get-session');
      const user = result.value.data?.user;
      return {
        ok: true,
        value: user
          ? { id: user.id, email: user.email, name: user.name, image: user.image ?? null }
          : null,
      };
    },

    async accessToken(): Promise<AdapterResult<AccessToken | null>> {
      const result = await guard(() => client.token());
      if (!result.ok) return result;
      const { data, error } = result.value;
      // 401: there is no session (it expired or was closed in another tab).
      if (error) return error.status === 401 ? { ok: true, value: null } : failure(error, '/token');
      const token = data?.token;
      if (!token) return authFailure('invalid_response', 'Better Auth did not return a token');
      const expiresAt = jwtExpiry(token);
      if (expiresAt === null) return authFailure('invalid_response', 'The token has no expiry');
      // The session is a cookie shared by every tab: `sub` tells whose token this is.
      const subject = jwtSubject(token);
      return {
        ok: true,
        value: subject === null ? { token, expiresAt } : { token, expiresAt, subject },
      };
    },

    async signIn(input): Promise<AdapterResult<AuthStep>> {
      const result = await guard(() =>
        client.signIn.email({ email: input.email.trim(), password: input.password }),
      );
      if (!result.ok) return result;
      if (result.value.error) return failure(result.value.error, '/sign-in');
      return { ok: true, value: { step: 'signed_in' } };
    },

    async signUp(input): Promise<AdapterResult<AuthStep>> {
      if (!capabilities.signUp)
        return authFailure('auth_feature_disabled', 'Sign-up is not available');
      const email = input.email.trim();
      const result = await guard(() =>
        client.signUp.email({ email, password: input.password, name: signUpName(email) }),
      );
      if (!result.ok) return result;
      if (result.value.error) return failure(result.value.error, '/sign-up');
      // With mandatory email verification no session is opened: the user must sign in afterwards.
      return {
        ok: true,
        value: result.value.data?.token ? { step: 'signed_in' } : { step: 'sign_in' },
      };
    },

    async signOut(): Promise<AdapterResult<void>> {
      const result = await guard(() => client.signOut());
      if (!result.ok) return result;
      // 401: there was no session anymore, which is what was requested.
      if (result.value.error && result.value.error.status !== 401)
        return failure(result.value.error, '/sign-out');
      return { ok: true, value: undefined };
    },
  };
}

/** Better Auth codes → stable UI codes. Never reveals whether an account exists. */
export function mapError(
  error: BetterAuthFailure | null | undefined,
  retryAfter?: number,
): AuthError {
  const code = error?.code ?? '';
  const status = error?.status ?? 0;
  if (status === 429 || code === 'TOO_MANY_REQUESTS') {
    return {
      code: 'rate_limited',
      message: 'Too many attempts',
      ...(retryAfter ? { retryAfter } : {}),
    };
  }
  switch (code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return { code: 'invalid_credentials', message: 'Invalid credentials' };
    case 'INVALID_EMAIL':
      return {
        code: 'validation_error',
        message: 'Invalid data',
        issues: [{ path: ['email'], message: 'Invalid email' }],
      };
    case 'PASSWORD_TOO_SHORT':
    case 'PASSWORD_TOO_LONG':
      return {
        code: 'validation_error',
        message: 'Invalid data',
        issues: [{ path: ['password'], message: 'The password does not meet the policy' }],
      };
    case 'EMAIL_NOT_VERIFIED':
      return { code: 'email_not_verified', message: 'Email not verified' };
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      // The generic text avoids confirming that the email is registered.
      return { code: 'sign_up_failed', message: 'Sign-up could not be completed' };
    case 'INVALID_ORIGIN':
    case 'MISSING_OR_NULL_ORIGIN':
      return {
        code: 'auth_unavailable',
        message: 'The web origin is not authorized in Better Auth',
      };
  }
  if (status === 0) return { code: 'network_error', message: 'Could not connect to the server' };
  if (status >= 500)
    return { code: 'auth_unavailable', message: 'Authentication is not available' };
  return { code: 'invalid_request', message: 'The request is not valid' };
}

/** The Better Auth client may throw (network, JSON): here it is converted into a result. */
async function guard<T>(call: () => Promise<T>): Promise<AdapterResult<T>> {
  try {
    return { ok: true, value: await call() };
  } catch {
    return authFailure('network_error', 'Could not connect to the server');
  }
}
