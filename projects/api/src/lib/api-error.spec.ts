import { describe, expect, it } from 'vitest';
import { ApiError, apiErrorContext } from './api-error';

describe('apiErrorContext', () => {
  it('tags an ApiError with its code, status and request id, and groups it by code and status', () => {
    const error = new ApiError(500, { code: 'internal', message: 'Internal error' }, 'req-1');
    expect(apiErrorContext(error)).toEqual({
      tags: { 'api.code': 'internal', 'api.status': '500', 'api.request_id': 'req-1' },
      group: ['api-error', 'internal', '500'],
    });
  });

  it('leaves out a missing request id, the message and the field issues', () => {
    const error = new ApiError(422, {
      code: 'validation_failed',
      message: 'Ana García is invalid',
      errors: { name: [{ code: 'length', message: 'Invalid length' }] },
    });
    expect(apiErrorContext(error)).toEqual({
      tags: { 'api.code': 'validation_failed', 'api.status': '422' },
      group: ['api-error', 'validation_failed', '422'],
    });
  });

  it('is null for other errors', () => {
    expect(apiErrorContext(new Error('boom'))).toBeNull();
    expect(apiErrorContext('text')).toBeNull();
  });
});
