import {
  DestroyRef,
  InjectionToken,
  computed,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  signal,
  type EnvironmentProviders,
  type Signal,
} from '@angular/core';
import {
  authFailure,
  type AccessToken,
  type AdapterResult,
  type AuthAdapter,
  type AuthCapabilities,
  type AuthError,
  type AuthIssue,
  type AuthStep,
  type AuthUser,
  type PasswordPolicy,
} from './adapter';

export type AuthResult =
  | { readonly ok: true; readonly step: AuthStep }
  | { readonly ok: false; readonly error: AuthError };
export type AuthDone = { readonly ok: true } | { readonly ok: false; readonly error: AuthError };
export type AuthOperation =
  | 'signIn'
  | 'signUp'
  | 'confirmSignUp'
  | 'challenge'
  | 'forgotPassword'
  | 'resetPassword';

export interface WxAuthConfig {
  readonly adapter: AuthAdapter;
  /**
   * Runs before publishing another identity (sign in, sign out, user change): cancels and clears
   * the previous user's data. With `@wernyx/api`: `onIdentityChange: injectApiCacheReset()`.
   */
  readonly onIdentityChange?: () => void | Promise<void>;
  /** Margin before `exp` to refresh the token. Defaults to 30 s. */
  readonly refreshMarginMs?: number;
  /** Clock (for tests). */
  readonly now?: () => number;
  /**
   * `BroadcastChannel` name used to tell the app's other tabs that the identity changed (sign in, sign
   * out, another user), so they check the session at once instead of showing the previous user's data
   * until their token expires. Defaults to `wx-auth`; `false` turns it off. Apps sharing an origin
   * but not a session need different names.
   */
  readonly crossTab?: string | false;
}

/** Message between tabs: the identity this tab has just published (`null`: signed out). */
interface IdentityMessage {
  readonly type: 'identity';
  readonly user: string | null;
}

function isIdentityMessage(value: unknown): value is IdentityMessage {
  if (typeof value !== 'object' || value === null) return false;
  const user: unknown = Reflect.get(value, 'user');
  return Reflect.get(value, 'type') === 'identity' && (user === null || typeof user === 'string');
}

const NO_CAPABILITIES: AuthCapabilities = Object.freeze({ signUp: false, passwordReset: false });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Tokens remembered per identity to recognize a late 401; a few are enough. */
const ISSUED_LIMIT = 16;

/**
 * Application session, independent of the provider. It is registered with `provideWxAuthSession` and used
 * with `inject(WxAuthSession)`:
 *
 *   @if (!auth.ready()) { loading } @else if (auth.user()) { app } @else { <wx-sign-in /> }
 *
 * Besides `<wx-sign-in>` (`provideWxAuth(() => inject(WxAuthSession))`), it fulfils the `@wernyx/api`
 * credentials contract (`provideApiCredentials(() => inject(WxAuthSession))`): the token lives only
 * in memory, is refreshed before it expires and there are never two refreshes at once.
 *
 * Methods never throw: they return `{ ok: true, … }` or `{ ok: false, error }`.
 */
export class WxAuthSession {
  private readonly adapter: AuthAdapter;
  private readonly onIdentityChange: () => void | Promise<void>;
  private readonly refreshMarginMs: number;
  private readonly now: () => number;

  private readonly userSignal = signal<AuthUser | null>(null);
  private readonly readySignal = signal(false);
  private readonly contractReadySignal = signal(false);
  private readonly running = signal(0);
  /** Changes with each identity: what started under another generation does not touch the current one. */
  private generation = 0;
  private transitions = 0;
  private token: AccessToken | null = null;
  private tokenRequest: Promise<string | null> | null = null;
  private issued = new Set<string>();
  private readonly channel: BroadcastChannel | null;
  /** Off if the provider's `subject` turned out not to be `AuthUser.id` (a custom JWT `sub`). */
  private checkSubject = true;

  /** Whether there is a session is known and the user is not changing. Until then, show a loading indicator. */
  readonly ready: Signal<boolean> = this.readySignal.asReadonly();
  /** Session user, or null. */
  readonly user: Signal<AuthUser | null> = this.userSignal.asReadonly();
  /** A step is in progress (to disable buttons). */
  readonly pending: Signal<boolean> = computed(() => this.running() > 0);
  /** What the provider supports. Empty until the session is known. */
  readonly capabilities: Signal<AuthCapabilities>;
  readonly passwordPolicy: Signal<PasswordPolicy | null>;
  /** The session has been checked at least once: input can now be validated and submitted. */
  readonly contractReady: Signal<boolean> = this.contractReadySignal.asReadonly();

  constructor(config: WxAuthConfig) {
    this.adapter = config.adapter;
    this.onIdentityChange = config.onIdentityChange ?? (() => undefined);
    this.refreshMarginMs = config.refreshMarginMs ?? 30_000;
    this.now = config.now ?? Date.now;
    this.capabilities = computed(() =>
      this.contractReadySignal() ? this.adapter.capabilities : NO_CAPABILITIES,
    );
    this.passwordPolicy = computed(() =>
      this.contractReadySignal() ? this.adapter.passwordPolicy : null,
    );
    this.channel =
      config.crossTab !== false && typeof BroadcastChannel === 'function'
        ? new BroadcastChannel(config.crossTab ?? 'wx-auth')
        : null;
    if (this.channel) {
      this.channel.onmessage = (event: MessageEvent<unknown>) => {
        // Another tab changed identity: the session (a shared cookie) is checked again.
        if (isIdentityMessage(event.data) && event.data.user !== (this.userSignal()?.id ?? null))
          void this.refresh();
      };
    }
  }

  /** Stops listening to other tabs. `provideWxAuthSession` calls it when the app is destroyed. */
  dispose(): void {
    this.channel?.close();
  }

  /** Asks the provider again who the user is. Called automatically at startup. */
  async refresh(): Promise<AuthDone> {
    const generation = this.generation;
    const result = await this.adapter.session();
    if (!result.ok) {
      // Without a response it is unknown whether there is a session: the sign-in screen is shown, and it will report what happens on the attempt.
      if (!this.readySignal() && this.transitions === 0) this.readySignal.set(true);
      this.contractReadySignal.set(true);
      return result;
    }
    this.contractReadySignal.set(true);
    // If another operation changed the identity in the meantime, this response is stale.
    if (generation === this.generation) await this.changeIdentity(result.value);
    return { ok: true };
  }

  signIn(input: { email: string; password: string }): Promise<AuthResult> {
    return this.step('signIn', input, () => this.adapter.signIn(input));
  }

  signUp(input: { email: string; password: string }): Promise<AuthResult> {
    return this.step('signUp', input, () => this.adapter.signUp(input));
  }

  confirmSignUp(input: { email: string; code: string }): Promise<AuthResult> {
    const confirm = this.adapter.confirmSignUp?.bind(this.adapter);
    return this.step('confirmSignUp', input, confirm ? () => confirm(input) : null);
  }

  /** Next step of a sign-in in progress (MFA code or new password). */
  respond(input: { code: string } | { newPassword: string }): Promise<AuthResult> {
    const respond = this.adapter.respond?.bind(this.adapter);
    return this.step('challenge', input, respond ? () => respond(input) : null);
  }

  forgotPassword(input: { email: string }): Promise<AuthResult> {
    const forgot = this.adapter.forgotPassword?.bind(this.adapter);
    return this.step(
      'forgotPassword',
      input,
      forgot && this.adapter.capabilities.passwordReset ? () => forgot(input) : null,
    );
  }

  resetPassword(input: { email: string; code: string; password: string }): Promise<AuthResult> {
    const reset = this.adapter.resetPassword?.bind(this.adapter);
    return this.step(
      'resetPassword',
      input,
      reset && this.adapter.capabilities.passwordReset ? () => reset(input) : null,
    );
  }

  /**
   * Ends the session. If the provider has not ended it (offline, 5xx), it does not pretend to have signed
   * out: the error is returned so the app can notify the user.
   */
  async signOut(): Promise<AuthDone> {
    this.running.update((count) => count + 1);
    try {
      const result = await this.adapter.signOut();
      if (!result.ok && this.userSignal() !== null) return result;
      await this.changeIdentity(null);
      return { ok: true };
    } finally {
      this.running.update((count) => count - 1);
    }
  }

  /** Checks an input before submitting it, with the provider's policy. */
  validate(operation: AuthOperation, input: unknown): readonly AuthIssue[] {
    if (!this.contractReadySignal())
      return [{ path: [], message: 'Authentication is not available yet' }];
    if (typeof input !== 'object' || input === null) return [{ path: [], message: 'Invalid data' }];
    const issues: AuthIssue[] = [];
    const text = (key: string): string | null => {
      const value: unknown = Reflect.get(input, key);
      return typeof value === 'string' ? value : null;
    };
    const needsEmail = operation !== 'challenge';
    if (needsEmail && !EMAIL.test((text('email') ?? '').trim()))
      issues.push({ path: ['email'], message: 'Invalid email' });
    const password = text('password') ?? text('newPassword');
    if (operation === 'signIn' && !text('password'))
      issues.push({ path: ['password'], message: 'Required' });
    if (
      operation === 'signUp' ||
      operation === 'resetPassword' ||
      (operation === 'challenge' && 'newPassword' in input)
    ) {
      const policy = this.adapter.passwordPolicy;
      const length = password === null ? 0 : [...password.normalize('NFKC')].length;
      if (password === null || (policy && (length < policy.min || length > policy.max))) {
        issues.push({ path: ['password'], message: 'The password does not meet the policy' });
      }
    }
    if (
      (operation === 'confirmSignUp' ||
        operation === 'resetPassword' ||
        (operation === 'challenge' && 'code' in input)) &&
      !text('code')?.trim()
    ) {
      issues.push({ path: ['code'], message: 'Required' });
    }
    return issues;
  }

  // ---------- Credentials for the API (`ApiCredentials` contract of @wernyx/api) ----------

  /** Token for `Authorization: Bearer`, or null without a session. Only one request to the provider at a time. */
  async accessToken(
    options: { readonly forceRefresh: boolean } = { forceRefresh: false },
  ): Promise<string | null> {
    if (this.userSignal() === null) return null;
    if (
      !options.forceRefresh &&
      this.token &&
      this.token.expiresAt - this.refreshMarginMs > this.now()
    ) {
      return this.token.token;
    }
    if (options.forceRefresh) this.token = null;
    this.tokenRequest ??= this.fetchToken().finally(() => (this.tokenRequest = null));
    return this.tokenRequest;
  }

  /**
   * The API rejected `token`. If it belongs to the current identity, the provider is asked again: if
   * the session no longer exists, the user is signed out; if it exists, the user stays (the problem is
   * the API's and will show up as an error). A token from a previous identity is ignored.
   */
  unauthorized(token: string): void {
    if (!this.issued.has(token)) return;
    this.issued.delete(token);
    if (this.token?.token === token) this.token = null;
    void this.refresh();
  }

  private async fetchToken(): Promise<string | null> {
    const generation = this.generation;
    const result = await this.adapter.accessToken();
    if (generation !== this.generation) return null;
    if (!result.ok || result.value === null) {
      this.token = null;
      return null;
    }
    const subject = result.value.subject;
    const current = this.userSignal()?.id;
    if (this.checkSubject && subject !== undefined && subject !== current) {
      // The session now belongs to someone else (signed in from another tab): its token is not used
      // under this identity; the session is checked again, which clears the data and publishes that user.
      this.token = null;
      void this.refresh().then(() => {
        if (this.userSignal()?.id !== current) return;
        // Same user per the provider: its `sub` is not the user id, so it cannot be compared.
        this.checkSubject = false;
        console.warn(
          '[@wernyx/auth] The token subject is not the user id; identity changes are only detected per tab.',
        );
      });
      return null;
    }
    this.token = result.value;
    if (this.issued.size >= ISSUED_LIMIT) {
      const oldest = this.issued.values().next();
      if (!oldest.done) this.issued.delete(oldest.value);
    }
    this.issued.add(result.value.token);
    return result.value.token;
  }

  // ---------- Steps ----------

  private async step(
    operation: AuthOperation,
    input: unknown,
    run: (() => Promise<AdapterResult<AuthStep>>) | null,
  ): Promise<AuthResult> {
    if (!run) return authFailure('unsupported_step', 'The provider does not support this step');
    const issues = this.validate(operation, input);
    if (issues.length > 0) return authFailure('validation_error', 'Invalid data', { issues });
    this.running.update((count) => count + 1);
    try {
      const result = await run();
      if (!result.ok) return result;
      if (result.value.step === 'signed_in') {
        const session = await this.adapter.session();
        if (!session.ok) return session;
        if (session.value === null)
          return authFailure('invalid_response', 'The provider did not open the session');
        await this.changeIdentity(session.value);
      }
      return { ok: true, step: result.value };
    } finally {
      this.running.update((count) => count - 1);
    }
  }

  /**
   * Publishes another identity. First it changes the generation (pending work is invalidated), then
   * clears the previous identity's data and finally publishes the user.
   */
  private async changeIdentity(next: AuthUser | null): Promise<void> {
    const current = this.userSignal();
    if (current?.id === next?.id) {
      if (
        next &&
        (current?.email !== next.email ||
          current?.name !== next.name ||
          current?.image !== next.image)
      ) {
        this.userSignal.set(next);
      }
      this.readySignal.set(true);
      return;
    }
    this.generation++;
    this.transitions++;
    this.token = null;
    this.tokenRequest = null;
    this.issued = new Set();
    this.readySignal.set(false);
    try {
      await this.onIdentityChange();
    } finally {
      this.userSignal.set(next);
      this.transitions--;
      if (this.transitions === 0) this.readySignal.set(true);
      const message: IdentityMessage = { type: 'identity', user: next?.id ?? null };
      this.channel?.postMessage(message);
    }
  }
}

const AUTH_CONFIG = new InjectionToken<() => WxAuthConfig>('@wernyx/auth: configuration');

/**
 * Registers `WxAuthSession` and checks the session at startup (without blocking startup: meanwhile,
 * `ready()` is false). `config` runs in an injection context:
 *
 *   provideWxAuthSession(() => ({
 *     adapter: betterAuthAdapter({ baseURL: `${location.origin}/auth` }),
 *     onIdentityChange: injectApiCacheReset(),
 *   }))
 */
export function provideWxAuthSession(config: () => WxAuthConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: AUTH_CONFIG, useValue: config },
    {
      provide: WxAuthSession,
      useFactory: () => {
        const auth = new WxAuthSession(inject(AUTH_CONFIG)());
        inject(DestroyRef).onDestroy(() => auth.dispose());
        return auth;
      },
    },
    provideEnvironmentInitializer(() => {
      void inject(WxAuthSession).refresh();
    }),
  ]);
}
