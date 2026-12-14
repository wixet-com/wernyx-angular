import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthAdapter } from './adapter';
import { WxAuthSession, provideWxAuthSession } from './auth';
import { authGuard, guestGuard, provideAuthNavigation, safeReturnUrl } from './guards';

const adapter = (signedIn: boolean): AuthAdapter => ({
  capabilities: { signUp: false, passwordReset: false },
  passwordPolicy: null,
  session: async () => ({
    ok: true,
    value: signedIn ? { id: 'u1', email: 'a@b.c', name: 'A' } : null,
  }),
  accessToken: async () => ({ ok: true, value: null }),
  signIn: async () => ({ ok: true, value: { step: 'signed_in' } }),
  signUp: async () => ({ ok: true, value: { step: 'signed_in' } }),
  signOut: async () => ({ ok: true, value: undefined }),
});

@Component({ template: '' })
class Page {}

/** Navigates with the real routes and returns the URL reached. */
async function navigate(url: string, signedIn: boolean): Promise<string> {
  TestBed.configureTestingModule({
    providers: [
      provideWxAuthSession(() => ({ adapter: adapter(signedIn) })),
      provideRouter([
        { path: 'login', canMatch: [guestGuard('/products')], component: Page },
        { path: '', canMatch: [authGuard()], children: [{ path: '**', component: Page }] },
      ]),
    ],
  });
  const router = TestBed.inject(Router);
  await router.navigateByUrl(url);
  return router.url;
}

describe('guards', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('without a session goes to sign-in with the requested route', async () => {
    expect(await navigate('/products/42', false)).toBe('/login?returnUrl=%2Fproducts%2F42');
  });

  it('with a session lets through', async () => {
    expect(await navigate('/products/42', true)).toBe('/products/42');
  });

  it('with a session, the sign-in screen goes home', async () => {
    expect(await navigate('/login', true)).toBe('/products');
  });

  it('returnUrl only accepts internal routes', () => {
    expect(safeReturnUrl('/products?x=1')).toBe('/products?x=1');
    expect(safeReturnUrl('//evil.example.com')).toBe('/');
    expect(safeReturnUrl('/\\evil.example.com')).toBe('/');
    expect(safeReturnUrl('https://evil.example.com')).toBe('/');
    expect(safeReturnUrl(null, '/home')).toBe('/home');
  });
});

describe('navigation on identity change', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('on sign-in returns to the requested route and on sign-out goes to sign-in', async () => {
    let signedIn = false;
    TestBed.configureTestingModule({
      providers: [
        provideWxAuthSession(() => ({
          adapter: {
            ...adapter(false),
            session: async () => ({
              ok: true,
              value: signedIn ? { id: 'u1', email: 'a@b.c', name: 'A' } : null,
            }),
            signIn: async () => {
              signedIn = true;
              return { ok: true, value: { step: 'signed_in' } };
            },
            signOut: async () => {
              signedIn = false;
              return { ok: true, value: undefined };
            },
          },
        })),
        provideRouter([
          { path: 'login', canMatch: [guestGuard()], component: Page },
          { path: '', canMatch: [authGuard()], children: [{ path: '**', component: Page }] },
        ]),
        provideAuthNavigation(),
      ],
    });
    const router = TestBed.inject(Router);
    const auth = TestBed.inject(WxAuthSession);
    const settle = (url: string) =>
      vi.waitFor(() => {
        TestBed.tick();
        expect(router.url).toBe(url);
      });

    await router.navigateByUrl('/products/42');
    await settle('/login?returnUrl=%2Fproducts%2F42');

    await auth.signIn({ email: 'a@b.c', password: 'correct-long-one' });
    await settle('/products/42');

    await auth.signOut();
    await settle('/login?returnUrl=%2Fproducts%2F42');
  });
});
