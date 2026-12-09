import '@angular/compiler';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CancelledError, QueryClient } from '@tanstack/angular-query-experimental';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, CLIENT_ERROR_CODES } from './api-error';
import { isReportableApiFailure, provideApiErrorReporting, provideWixetApi } from './provide-api';

const failure = (status: number, code: string) => new ApiError(status, { code, message: code });

describe('isReportableApiFailure', () => {
  it('reports server failures, unexpected responses and errors from the app code', () => {
    expect(isReportableApiFailure(failure(500, 'internal'))).toBe(true);
    expect(isReportableApiFailure(failure(503, 'unavailable'))).toBe(true);
    expect(isReportableApiFailure(failure(200, CLIENT_ERROR_CODES.unexpected))).toBe(true);
    expect(isReportableApiFailure(new TypeError('x is undefined'))).toBe(true);
  });

  it('does not report the API expected answers, offline users or cancellations', () => {
    for (const [status, code] of [
      [404, 'not_found'],
      [409, 'user_in_use'],
      [422, 'validation_failed'],
      [401, 'unauthorized'],
      [0, CLIENT_ERROR_CODES.network],
    ] as const) {
      expect(isReportableApiFailure(failure(status, code))).toBe(false);
    }
    expect(isReportableApiFailure(new CancelledError())).toBe(false);
  });
});

describe('provideApiErrorReporting', () => {
  function setup(filter?: (error: unknown) => boolean) {
    const report = vi.fn<(error: unknown) => void>();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideWixetApi(),
        provideApiErrorReporting(() => report, filter ? { filter } : {}),
      ],
    });
    return { report, client: TestBed.inject(QueryClient) };
  }

  it('reports queries and mutations that end in a reportable error, once', async () => {
    const { report, client } = setup();
    const server = failure(500, 'internal');
    await expect(
      client.fetchQuery({ queryKey: ['a'], queryFn: () => Promise.reject(server), retry: false }),
    ).rejects.toBe(server);
    const conflict = failure(409, 'user_in_use');
    await expect(
      client.fetchQuery({ queryKey: ['b'], queryFn: () => Promise.reject(conflict), retry: false }),
    ).rejects.toBe(conflict);
    const bug = new TypeError('bug');
    await expect(
      client
        .getMutationCache()
        .build(client, { mutationFn: () => Promise.reject(bug) })
        .execute(undefined),
    ).rejects.toBe(bug);

    expect(report.mock.calls).toEqual([[server], [bug]]);
  });

  it('accepts its own filter', async () => {
    const { report, client } = setup((error) => error instanceof ApiError && error.status === 409);
    const conflict = failure(409, 'user_in_use');
    await expect(
      client.fetchQuery({ queryKey: ['c'], queryFn: () => Promise.reject(conflict), retry: false }),
    ).rejects.toBe(conflict);
    expect(report).toHaveBeenCalledWith(conflict);
  });
});
