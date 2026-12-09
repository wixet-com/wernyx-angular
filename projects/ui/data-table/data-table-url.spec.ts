import { describe, expect, it } from 'vitest';
import type { WxFilterType } from './data-table-filters';
import { paramsToState, stateToParams, type WxUrlState } from './data-table-url';

const TYPES = new Map<string, WxFilterType>([
  ['name', 'text'],
  ['size', 'number'],
  ['status', 'multiSelect'],
  ['created', 'date'],
  ['archived', 'boolean'],
]);

describe('table state in the URL', () => {
  const state: WxUrlState = {
    sorting: [
      { id: 'name', desc: false },
      { id: 'created', desc: true },
    ],
    filters: [
      { id: 'name', value: 'demo' },
      { id: 'size', value: [10, null] },
      { id: 'status', value: ['ready', 'failed'] },
      { id: 'created', value: { from: '2026-10-05', to: '2026-10-01' } },
      { id: 'archived', value: false },
    ],
    pageIndex: 2,
    pageSize: 50,
  };

  it('serializes to readable parameters and clears the unused ones', () => {
    expect(stateToParams(state, TYPES, '', 25)).toEqual({
      sort: 'name,-created',
      page: '3',
      size: '50',
      'f.name': 'demo',
      'f.size': '10..',
      'f.status': ['ready', 'failed'],
      'f.created': '2026-10-01..2026-10-05',
      'f.archived': 'false',
    });
    const empty = stateToParams(
      { sorting: [], filters: [], pageIndex: 0, pageSize: 25 },
      TYPES,
      'v.',
      25,
    );
    expect(Object.values(empty).every((value) => value === null)).toBe(true);
    expect(Object.keys(empty)).toContain('v.f.name');
  });

  it('round trip', () => {
    const params = stateToParams(state, TYPES, 'v.', 25);
    const back = paramsToState(params as Record<string, string | string[]>, TYPES, 'v.', 25);
    expect(back.sorting).toEqual(state.sorting);
    expect(back.pageIndex).toBe(2);
    expect(back.pageSize).toBe(50);
    expect(back.filters).toEqual([
      { id: 'name', value: 'demo' },
      { id: 'size', value: [10, null] },
      { id: 'status', value: ['ready', 'failed'] },
      { id: 'created', value: { from: '2026-10-01', to: '2026-10-05' } },
      { id: 'archived', value: false },
    ]);
  });

  it('ignores broken or unknown values', () => {
    const back = paramsToState(
      {
        page: 'abc',
        size: '99999',
        'f.created': 'yesterday..',
        'f.archived': 'maybe',
        'f.other': 'x',
      },
      TYPES,
      '',
      25,
    );
    expect(back).toEqual({ sorting: [], filters: [], pageIndex: 0, pageSize: 25 });
  });
});
