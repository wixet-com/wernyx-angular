import {
  HttpErrorResponse,
  type HttpEvent,
  type HttpHandlerFn,
  type HttpInterceptorFn,
  type HttpRequest,
} from '@angular/common/http';
import { InjectionToken, inject } from '@angular/core';
import { catchError, from, switchMap, throwError, type Observable } from 'rxjs';
import { toApiError } from './api-error';
import { API_CREDENTIALS, type ApiCredentials } from './credentials';

export interface ApiEndpoint {
  /** Prefix orval generates the paths with (`output.baseUrl` in orval.config). No trailing slash. */
  readonly prefix: string;
  /** Actual origin of the API, if it is not the same as the web app's. No trailing slash. */
  readonly baseUrl: string | null;
}

export const API_ENDPOINT = new InjectionToken<ApiEndpoint>('@wernyx/api: endpoint');

/** Does this request go to the API? Only those carry the token and are translated to `ApiError`. */
export function isApiRequest(url: string, endpoint: ApiEndpoint): boolean {
  return (
    url === endpoint.prefix ||
    url.startsWith(`${endpoint.prefix}/`) ||
    url.startsWith(`${endpoint.prefix}?`)
  );
}

/** `/api/products` → `https://api.example.com/products` (or unchanged if the API is on the same origin). */
export function resolveApiUrl(url: string, endpoint: ApiEndpoint): string {
  return endpoint.baseUrl === null ? url : endpoint.baseUrl + url.slice(endpoint.prefix.length);
}

/**
 * Interceptor for API requests (registered by `provideWixetApi`):
 *
 * 1. It only acts on URLs with the API prefix; the rest (assets, third parties) passes through untouched
 *    and **never** receives the token.
 * 2. Resolves the URL against `baseUrl`.
 * 3. Adds `Authorization: Bearer` if there is a session. On a 401 it requests a new token and retries
 *    **once**; if it fails again, it notifies the credentials so they end that session.
 * 4. Converts any failure into `ApiError`.
 */
export const wixetApiInterceptor: HttpInterceptorFn = (request, next) => {
  const endpoint = inject(API_ENDPOINT);
  if (!isApiRequest(request.url, endpoint)) return next(request);
  const credentials = inject(API_CREDENTIALS, { optional: true });
  const target = request.clone({ url: resolveApiUrl(request.url, endpoint) });
  const sent = credentials ? sendWithCredentials(target, next, credentials) : next(target);
  return sent.pipe(catchError((error: unknown) => throwError(() => toApiError(error))));
};

function sendWithCredentials(
  request: HttpRequest<unknown>,
  next: HttpHandlerFn,
  credentials: ApiCredentials,
): Observable<HttpEvent<unknown>> {
  return from(credentials.accessToken({ forceRefresh: false })).pipe(
    switchMap((token) => {
      if (token === null) return next(request);
      return next(withToken(request, token)).pipe(
        catchError((error: unknown) => {
          if (!isUnauthorized(error)) return throwError(() => error);
          return from(credentials.accessToken({ forceRefresh: true })).pipe(
            switchMap((renewed) => {
              if (renewed === null || renewed === token) {
                credentials.unauthorized(token);
                return throwError(() => error);
              }
              return next(withToken(request, renewed)).pipe(
                catchError((retryError: unknown) => {
                  if (isUnauthorized(retryError)) credentials.unauthorized(renewed);
                  return throwError(() => retryError);
                }),
              );
            }),
          );
        }),
      );
    }),
  );
}

function withToken(request: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

function isUnauthorized(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 401;
}
