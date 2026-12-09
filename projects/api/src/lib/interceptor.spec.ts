import '@angular/compiler';
import { HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './api-error';
import { provideApiCredentials, type ApiCredentials } from './credentials';
import { provideWixetApi } from './provide-api';

function setup(options: { baseUrl?: string; credentials?: ApiCredentials } = {}) {
  TestBed.configureTestingModule({
    providers: [
      provideWixetApi({ baseUrl: options.baseUrl }),
      provideHttpClientTesting(),
      ...(options.credentials ? [provideApiCredentials(() => options.credentials!)] : []),
    ],
  });
  return { http: TestBed.inject(HttpClient), backend: TestBed.inject(HttpTestingController) };
}

/** Test credentials: each `forceRefresh` hands out the next token in the list. */
function fakeCredentials(tokens: (string | null)[]) {
  let current = tokens.shift() ?? null;
  const credentials = {
    accessToken: vi.fn(async ({ forceRefresh }: { forceRefresh: boolean }) => {
      if (forceRefresh) current = tokens.shift() ?? null;
      return current;
    }),
    unauthorized: vi.fn<(token: string) => void>(),
  };
  return credentials;
}

/** Lets the token promises resolve before checking the pending requests. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('API interceptor', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('resolves the prefix against baseUrl and adds the token', async () => {
    const { http, backend } = setup({
      baseUrl: 'https://api.example.com/',
      credentials: fakeCredentials(['t1']),
    });
    const response = firstValueFrom(http.get('/api/products', { params: { limit: 5 } }));
    await settle();
    const request = backend.expectOne('https://api.example.com/products?limit=5');
    expect(request.request.headers.get('Authorization')).toBe('Bearer t1');
    request.flush({ items: [] });
    await expect(response).resolves.toEqual({ items: [] });
  });

  it('never sends the token outside the API', async () => {
    const credentials = fakeCredentials(['t1']);
    const { http, backend } = setup({ credentials });
    const response = firstValueFrom(http.get('https://cdn.example.com/api/data.json'));
    const assets = firstValueFrom(http.get('/apiary/x.json'));
    await settle();
    const external = backend.expectOne('https://cdn.example.com/api/data.json');
    const local = backend.expectOne('/apiary/x.json');
    expect(external.request.headers.has('Authorization')).toBe(false);
    expect(local.request.headers.has('Authorization')).toBe(false);
    external.flush({});
    local.flush({});
    await Promise.all([response, assets]);
    expect(credentials.accessToken).not.toHaveBeenCalled();
  });

  it('without a session the request goes out without Authorization', async () => {
    const { http, backend } = setup({ credentials: fakeCredentials([null]) });
    const response = firstValueFrom(http.get('/api/users'));
    await settle();
    const request = backend.expectOne('/api/users');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
    await response;
  });

  it('on a 401 refreshes the token and retries once', async () => {
    const credentials = fakeCredentials(['old', 'new']);
    const { http, backend } = setup({ credentials });
    const response = firstValueFrom(http.post('/api/products', { name: 'x' }));
    await settle();
    backend
      .expectOne('/api/products')
      .flush(
        { code: 'unauthorized', message: 'Unauthorized' },
        { status: 401, statusText: 'Unauthorized' },
      );
    await settle();
    const retry = backend.expectOne('/api/products');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new');
    expect(retry.request.body).toEqual({ name: 'x' });
    retry.flush({ id: '1' });
    await expect(response).resolves.toEqual({ id: '1' });
    expect(credentials.unauthorized).not.toHaveBeenCalled();
  });

  it('if the refreshed token is also rejected, notifies with that token and throws ApiError', async () => {
    const credentials = fakeCredentials(['old', 'new']);
    const { http, backend } = setup({ credentials });
    const response = firstValueFrom(http.get('/api/me'));
    await settle();
    backend
      .expectOne('/api/me')
      .flush(
        { code: 'unauthorized', message: 'Unauthorized' },
        { status: 401, statusText: 'Unauthorized' },
      );
    await settle();
    backend
      .expectOne('/api/me')
      .flush(
        { code: 'unauthorized', message: 'Unauthorized' },
        { status: 401, statusText: 'Unauthorized' },
      );
    const error = await response.catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401, code: 'unauthorized' });
    expect(credentials.unauthorized).toHaveBeenCalledWith('new');
  });

  it('if there is no new token, does not retry and notifies with the rejected one', async () => {
    const credentials = fakeCredentials(['old', null]);
    const { http, backend } = setup({ credentials });
    const response = firstValueFrom(http.get('/api/me'));
    await settle();
    backend
      .expectOne('/api/me')
      .flush(
        { code: 'unauthorized', message: 'Unauthorized' },
        { status: 401, statusText: 'Unauthorized' },
      );
    await expect(response).rejects.toMatchObject({ code: 'unauthorized' });
    await settle();
    backend.verify();
    expect(credentials.unauthorized).toHaveBeenCalledWith('old');
  });

  it('converts the wx-api error format, with the problems per field', async () => {
    const { http, backend } = setup();
    const response = firstValueFrom(http.post('/api/products', {}));
    backend.expectOne('/api/products').flush(
      {
        code: 'validation_error',
        message: 'Invalid input',
        errors: { name: [{ code: 'length', message: 'Invalid length' }] },
      },
      { status: 422, statusText: 'Unprocessable Entity', headers: { 'x-request-id': 'req-1' } },
    );
    const error = await response.catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      code: 'validation_error',
      requestId: 'req-1',
      errors: { name: [{ code: 'length', message: 'Invalid length' }] },
      retryable: false,
    });
  });

  it('a response without the common format is marked as unexpected, without inventing the code', async () => {
    const { http, backend } = setup();
    const response = firstValueFrom(http.get('/api/products'));
    backend
      .expectOne('/api/products')
      .flush('<html>Bad gateway</html>', { status: 502, statusText: 'Bad Gateway' });
    await expect(response).rejects.toMatchObject({
      status: 502,
      code: 'unexpected_response',
      retryable: true,
    });
  });

  it('a network failure is network_error and can be retried', async () => {
    const { http, backend } = setup();
    const response = firstValueFrom(http.get('/api/products'));
    backend.expectOne('/api/products').error(new ProgressEvent('error'));
    await expect(response).rejects.toMatchObject({
      status: 0,
      code: 'network_error',
      retryable: true,
    });
  });

  it('rejects configurations that would leak data', () => {
    expect(() => provideWixetApi({ baseUrl: 'https://user:pass@api.example.com' })).toThrow(
      /credentials/,
    );
    expect(() => provideWixetApi({ prefix: 'api' })).toThrow(/prefix/);
  });
});
