import { describe, expect, it, vi } from 'vitest';
import { betterAuthAdapter, mapError } from './better-auth';

/** JWT without a valid signature: the adapter only reads `exp`. */
const jwt = (exp: number) => `x.${btoa(JSON.stringify({ sub: 'u1', exp })).replace(/=+$/, '')}.y`;

function server(routes: Record<string, () => Response>) {
  return vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    const route = Object.keys(routes).find((path) => url.pathname.endsWith(path));
    return route ? routes[route]() : new Response('{}', { status: 404 });
  });
}
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });

describe('Better Auth adapter', () => {
  it('reads the session user', async () => {
    const fetch = server({
      '/get-session': () =>
        json({
          user: { id: 'u1', email: 'ana@example.com', name: 'Ana', image: null },
          session: { id: 's1' },
        }),
    });
    const adapter = betterAuthAdapter({ baseURL: 'http://auth.test/api/auth', fetch });
    expect(await adapter.session()).toEqual({
      ok: true,
      value: { id: 'u1', email: 'ana@example.com', name: 'Ana', image: null },
    });
  });

  it('returns the JWT with its expiry and owner, and null without a session', async () => {
    let signedIn = true;
    const fetch = server({
      '/token': () =>
        signedIn ? json({ token: jwt(2_000_000_000) }) : json({ message: 'Unauthorized' }, 401),
    });
    const adapter = betterAuthAdapter({ baseURL: 'http://auth.test/api/auth', fetch });
    expect(await adapter.accessToken()).toEqual({
      ok: true,
      value: { token: jwt(2_000_000_000), expiresAt: 2_000_000_000_000, subject: 'u1' },
    });
    signedIn = false;
    expect(await adapter.accessToken()).toEqual({ ok: true, value: null });
  });

  it('translates invalid credentials and rate limiting', async () => {
    let attempts = 0;
    const fetch = server({
      '/sign-in/email': () =>
        ++attempts === 1
          ? json({ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' }, 401)
          : json({ message: 'Too many requests' }, 429, { 'X-Retry-After': '42' }),
    });
    const adapter = betterAuthAdapter({ baseURL: 'http://auth.test/api/auth', fetch });
    expect(await adapter.signIn({ email: 'ana@example.com', password: 'x' })).toMatchObject({
      ok: false,
      error: { code: 'invalid_credentials' },
    });
    expect(await adapter.signIn({ email: 'ana@example.com', password: 'x' })).toMatchObject({
      ok: false,
      error: { code: 'rate_limited', retryAfter: 42 },
    });
  });

  it('signs up with the name derived from the email', async () => {
    const fetch = server({
      '/sign-up/email': () => json({ token: 'session', user: { id: 'u1' } }),
    });
    const adapter = betterAuthAdapter({ baseURL: 'http://auth.test/api/auth', fetch });
    expect(
      await adapter.signUp({ email: ' ana@example.com ', password: 'contraseña-larga' }),
    ).toEqual({
      ok: true,
      value: { step: 'signed_in' },
    });
    const request = fetch.mock.calls[0][0];
    const body =
      request instanceof Request
        ? await request.json()
        : JSON.parse(String(fetch.mock.calls[0][1]?.body));
    expect(body).toMatchObject({ email: 'ana@example.com', name: 'ana' });
  });

  it('offline is network_error and never reveals whether the account exists', async () => {
    const adapter = betterAuthAdapter({
      baseURL: 'http://auth.test/api/auth',
      fetch: vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    });
    expect(await adapter.signIn({ email: 'ana@example.com', password: 'x' })).toMatchObject({
      ok: false,
      error: { code: 'network_error' },
    });
    expect(mapError({ code: 'USER_ALREADY_EXISTS', status: 422 }).code).toBe('sign_up_failed');
  });
});
