import '@angular/compiler';
import { describe, expect, it, vi } from 'vitest';
import type { AccessToken, AdapterResult, AuthAdapter, AuthUser } from './adapter';
import { WxAuthSession } from './auth';

const ANA: AuthUser = { id: 'u1', email: 'ana@example.com', name: 'Ana' };
const LUIS: AuthUser = { id: 'u2', email: 'luis@example.com', name: 'Luis' };

/** Promise the test resolves whenever it wants. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

function fakeAdapter(initial: AuthUser | null = null) {
  let user = initial;
  let counter = 0;
  const adapter = {
    capabilities: { signUp: true, passwordReset: false },
    passwordPolicy: {
      normalization: 'NFKC' as const,
      min: 8,
      max: 128,
      count: 'codepoints' as const,
    },
    session: vi.fn(
      async (): Promise<AdapterResult<AuthUser | null>> => ({ ok: true, value: user }),
    ),
    accessToken: vi.fn(
      async (): Promise<AdapterResult<AccessToken | null>> =>
        user
          ? { ok: true, value: { token: `${user.id}-t${++counter}`, expiresAt: 1_000_000 } }
          : { ok: true, value: null },
    ),
    signIn: vi.fn(async (input: { email: string }) => {
      user = input.email === LUIS.email ? LUIS : ANA;
      return { ok: true as const, value: { step: 'signed_in' as const } };
    }),
    signUp: vi.fn(async () => ({ ok: true as const, value: { step: 'signed_in' as const } })),
    signOut: vi.fn(async (): Promise<AdapterResult<void>> => {
      user = null;
      return { ok: true, value: undefined };
    }),
    setUser: (next: AuthUser | null) => (user = next),
  } satisfies AuthAdapter & { setUser(next: AuthUser | null): void };
  return adapter;
}

describe('WxAuthSession', () => {
  it('is not ready until the session is known', async () => {
    const auth = new WxAuthSession({ crossTab: false, adapter: fakeAdapter(ANA) });
    expect(auth.ready()).toBe(false);
    expect(auth.capabilities().signUp).toBe(false);
    await auth.refresh();
    expect(auth.ready()).toBe(true);
    expect(auth.user()).toEqual(ANA);
    expect(auth.capabilities().signUp).toBe(true);
  });

  it('clears the data before publishing another identity', async () => {
    const adapter = fakeAdapter();
    const seen: (AuthUser | null)[] = [];
    const auth = new WxAuthSession({
      crossTab: false,
      adapter,
      onIdentityChange: () => void seen.push(auth.user()),
    });
    await auth.refresh();
    await auth.signIn({ email: ANA.email, password: 'contraseña-larga' });
    expect(auth.user()).toEqual(ANA);
    await auth.signOut();
    expect(auth.user()).toBeNull();
    // On each change, the callback still sees the previous identity: data is never mixed.
    expect(seen).toEqual([null, ANA]);
  });

  it('keeps the token until shortly before expiry and requests only one at a time', async () => {
    let now = 0;
    const adapter = fakeAdapter(ANA);
    const auth = new WxAuthSession({ crossTab: false, adapter, now: () => now });
    await auth.refresh();
    const [a, b] = await Promise.all([auth.accessToken(), auth.accessToken()]);
    expect(a).toBe('u1-t1');
    expect(b).toBe('u1-t1');
    expect(adapter.accessToken).toHaveBeenCalledTimes(1);
    now = 1_000_000 - 31_000;
    expect(await auth.accessToken()).toBe('u1-t1');
    now = 1_000_000 - 29_000;
    expect(await auth.accessToken()).toBe('u1-t2');
    expect(await auth.accessToken({ forceRefresh: true })).toBe('u1-t3');
  });

  it('without a session does not request a token', async () => {
    const adapter = fakeAdapter();
    const auth = new WxAuthSession({ crossTab: false, adapter });
    await auth.refresh();
    expect(await auth.accessToken()).toBeNull();
    expect(adapter.accessToken).not.toHaveBeenCalled();
  });

  it('a token requested by the previous identity does not reach the new one', async () => {
    const adapter = fakeAdapter(ANA);
    const auth = new WxAuthSession({ crossTab: false, adapter });
    await auth.refresh();
    const slow = deferred<AdapterResult<AccessToken | null>>();
    adapter.accessToken.mockImplementationOnce(() => slow.promise);
    const pending = auth.accessToken();
    await auth.signOut();
    await auth.signIn({ email: LUIS.email, password: 'contraseña-larga' });
    slow.resolve({ ok: true, value: { token: 'from-ana', expiresAt: 1_000_000 } });
    expect(await pending).toBeNull();
    expect(await auth.accessToken()).toMatch(/^u2-/);
  });

  it('a 401 from the current identity checks the session again; a previous one is ignored', async () => {
    const adapter = fakeAdapter(ANA);
    const auth = new WxAuthSession({ crossTab: false, adapter });
    await auth.refresh();
    const anaToken = (await auth.accessToken())!;
    await auth.signOut();
    await auth.signIn({ email: LUIS.email, password: 'contraseña-larga' });
    const calls = adapter.session.mock.calls.length;
    auth.unauthorized(anaToken);
    expect(adapter.session.mock.calls.length).toBe(calls);
    expect(auth.user()).toEqual(LUIS);

    const luisToken = (await auth.accessToken())!;
    adapter.setUser(null); // the session expired in the provider
    auth.unauthorized(luisToken);
    await vi.waitFor(() => expect(auth.user()).toBeNull());
  });

  it('if the session is still alive after a 401, the user is not signed out', async () => {
    const adapter = fakeAdapter(ANA);
    const auth = new WxAuthSession({ crossTab: false, adapter });
    await auth.refresh();
    const token = (await auth.accessToken())!;
    auth.unauthorized(token);
    await vi.waitFor(() => expect(adapter.session).toHaveBeenCalledTimes(2));
    expect(auth.user()).toEqual(ANA);
  });

  it('does not pretend to sign out if the provider did not end the session', async () => {
    const adapter = fakeAdapter(ANA);
    adapter.signOut.mockResolvedValueOnce({
      ok: false,
      error: { code: 'network_error', message: 'offline' },
    });
    const auth = new WxAuthSession({ crossTab: false, adapter });
    await auth.refresh();
    expect(await auth.signOut()).toEqual({
      ok: false,
      error: { code: 'network_error', message: 'offline' },
    });
    expect(auth.user()).toEqual(ANA);
  });

  it('validates before submitting and rejects steps the provider does not have', async () => {
    const adapter = fakeAdapter();
    const auth = new WxAuthSession({ crossTab: false, adapter });
    await auth.refresh();
    const short = await auth.signUp({ email: 'ana@example.com', password: 'short' });
    expect(short).toMatchObject({
      ok: false,
      error: { code: 'validation_error', issues: [{ path: ['password'] }] },
    });
    expect(adapter.signUp).not.toHaveBeenCalled();
    expect(await auth.confirmSignUp({ email: 'ana@example.com', code: '1' })).toMatchObject({
      ok: false,
      error: { code: 'unsupported_step' },
    });
    expect(auth.validate('signIn', { email: 'not-an-email', password: '' })).toEqual([
      { path: ['email'], message: 'Invalid email' },
      { path: ['password'], message: 'Required' },
    ]);
  });

  it('if the provider does not respond, the sign-in screen is shown', async () => {
    const adapter = fakeAdapter();
    adapter.session.mockResolvedValueOnce({
      ok: false,
      error: { code: 'network_error', message: 'offline' },
    });
    const auth = new WxAuthSession({ crossTab: false, adapter });
    await auth.refresh();
    expect(auth.ready()).toBe(true);
    expect(auth.user()).toBeNull();
  });
});

/** One session cookie shared by every tab: each tab has its own adapter over the same session. */
function cookieSession(initial: AuthUser | null) {
  const state = { user: initial, counter: 0 };
  const tab = () => {
    const adapter = fakeAdapter();
    adapter.session.mockImplementation(async () => ({ ok: true, value: state.user }));
    adapter.accessToken.mockImplementation(async () =>
      state.user
        ? {
            ok: true,
            value: {
              token: `${state.user.id}-t${++state.counter}`,
              expiresAt: 1_000_000,
              subject: state.user.id,
            },
          }
        : { ok: true, value: null },
    );
    adapter.signIn.mockImplementation(async (input: { email: string }) => {
      state.user = input.email === LUIS.email ? LUIS : ANA;
      return { ok: true as const, value: { step: 'signed_in' as const } };
    });
    adapter.signOut.mockImplementation(async () => {
      state.user = null;
      return { ok: true, value: undefined };
    });
    return adapter;
  };
  return { state, tab };
}

let channels = 0;

describe('WxAuthSession across tabs', () => {
  it('does not use a token of another user: it changes identity and clears the data first', async () => {
    const session = cookieSession(ANA);
    const seen: (AuthUser | null)[] = [];
    const auth = new WxAuthSession({
      crossTab: false,
      adapter: session.tab(),
      onIdentityChange: () => void seen.push(auth.user()),
    });
    await auth.refresh();
    expect(await auth.accessToken()).toBe('u1-t1');

    // Another tab signs in as Luis: the cookie now belongs to him.
    session.state.user = LUIS;
    expect(await auth.accessToken({ forceRefresh: true })).toBeNull();
    await vi.waitFor(() => expect(auth.user()).toEqual(LUIS));
    // The data was cleared while the previous identity was still published.
    expect(seen).toEqual([null, ANA]);
    expect(await auth.accessToken()).toBe('u2-t3');
  });

  it('stops comparing if the token subject is not the user id', async () => {
    const adapter = fakeAdapter(ANA);
    adapter.accessToken.mockImplementation(async () => ({
      ok: true,
      value: { token: 't', expiresAt: 1_000_000, subject: 'other-id' },
    }));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const auth = new WxAuthSession({ crossTab: false, adapter });
    await auth.refresh();
    expect(await auth.accessToken()).toBeNull();
    await vi.waitFor(() => expect(warn).toHaveBeenCalledOnce());
    expect(auth.user()).toEqual(ANA);
    expect(await auth.accessToken({ forceRefresh: true })).toBe('t');
    warn.mockRestore();
  });

  it('tells the other tabs: they sign out or change user at once', async () => {
    const crossTab = `wx-auth-test-${++channels}`;
    const session = cookieSession(ANA);
    const first = new WxAuthSession({ crossTab, adapter: session.tab() });
    const second = new WxAuthSession({ crossTab, adapter: session.tab() });
    try {
      await Promise.all([first.refresh(), second.refresh()]);
      expect(second.user()).toEqual(ANA);

      await first.signOut();
      await vi.waitFor(() => expect(second.user()).toBeNull());

      await first.signIn({ email: LUIS.email, password: 'contraseña-larga' });
      await vi.waitFor(() => expect(second.user()).toEqual(LUIS));
    } finally {
      first.dispose();
      second.dispose();
    }
  });

  it('ignores messages that are not an identity change, and can be turned off', async () => {
    const crossTab = `wx-auth-test-${++channels}`;
    const adapter = fakeAdapter(ANA);
    const auth = new WxAuthSession({ crossTab, adapter });
    const other = new BroadcastChannel(crossTab);
    try {
      await auth.refresh();
      other.postMessage({ type: 'something-else' });
      other.postMessage({ type: 'identity', user: ANA.id });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(adapter.session).toHaveBeenCalledTimes(1);
    } finally {
      other.close();
      auth.dispose();
    }
  });
});
