import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { injectDataTable, wxColumns } from './data-table-state';

interface RecordRow {
  id: string;
  name: string;
  active: boolean;
  score: number;
}
const col = wxColumns<RecordRow>();
const COLUMNS = [
  col.accessor('name', { header: 'Name', meta: { filter: { type: 'text' } } }),
  col.accessor('active', { header: 'Active', meta: { filter: { type: 'boolean' } } }),
  col.accessor('score', { header: 'Score', meta: { filter: { type: 'number' } } }),
];
const CONTRACT = {
  paging: 'cursor' as const,
  sortKeys: ['name', 'id'],
  filters: { active: 'boolean' },
  defaultSort: 'id',
  defaultDirection: 'asc' as const,
  defaultLimit: 10,
  maxLimit: 25,
  isSortKey: (key: string) => key === 'name' || key === 'id',
  isLimit: (limit: number) => Number.isSafeInteger(limit) && limit > 0 && limit <= 25,
};

describe('list contract in the server table', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('only allows the sorting and equality filters announced by the contract', () => {
    TestBed.configureTestingModule({});
    const table = TestBed.runInInjectionContext(() =>
      injectDataTable<RecordRow>({
        mode: 'server',
        columns: COLUMNS,
        data: () => [],
        listContract: CONTRACT,
      }),
    );
    expect(table.table.getColumn('name')?.getCanSort()).toBe(true);
    expect(table.table.getColumn('score')?.getCanSort()).toBe(false);
    expect(table.filterTypes().has('active')).toBe(true);
    expect(table.filterTypes().has('name')).toBe(false); // text means "contains", not equality
    expect(table.filterTypes().has('score')).toBe(false);
    table.setFilter('name', 'Ana');
    table.setFilter('score', [1, 10]);
    table.setFilter('active', false);
    expect(table.request().filters).toEqual({ active: false });
    table.table.setSorting([
      { id: 'name', desc: false },
      { id: 'id', desc: true },
    ]);
    expect(table.request().sorting).toHaveLength(1);
    table.table.setPagination({ pageIndex: 1, pageSize: 50 });
    expect(table.request().pageSize).toBe(CONTRACT.defaultLimit);
  });

  it('a "contains" filter in the contract enables the text filter', () => {
    TestBed.configureTestingModule({});
    const table = TestBed.runInInjectionContext(() =>
      injectDataTable<RecordRow>({
        mode: 'server',
        columns: COLUMNS,
        data: () => [],
        listContract: { ...CONTRACT, filters: { name: 'contains', active: 'boolean' } },
      }),
    );
    expect(table.filterTypes().get('name')).toBe('text');
    table.setFilter('name', 'Ana');
    expect(table.request().filters).toEqual({ name: 'Ana' });
  });

  it('applies the contract length bounds to the text filter and drops a term the API would reject', () => {
    TestBed.configureTestingModule({});
    const table = TestBed.runInInjectionContext(() =>
      injectDataTable<RecordRow>({
        mode: 'server',
        columns: COLUMNS,
        data: () => [],
        listContract: {
          ...CONTRACT,
          filters: { name: 'contains' },
          filterLengths: { name: { min: 3, max: 100 } },
        },
      }),
    );
    expect(table.table.getColumn('name')?.columnDef.meta?.filter).toEqual({
      type: 'text',
      minLength: 3,
      maxLength: 100,
    });
    table.setFilter('name', 'An');
    expect(table.request().filters).toEqual({});
    table.setFilter('name', ' Ana ');
    expect(table.request().filters).toEqual({ name: ' Ana ' });
  });

  it('an equality filter is not offered as text ("contains" is not "equals")', () => {
    TestBed.configureTestingModule({});
    const table = TestBed.runInInjectionContext(() =>
      injectDataTable<RecordRow>({
        mode: 'server',
        columns: COLUMNS,
        data: () => [],
        listContract: { ...CONTRACT, filters: { name: 'equals' } },
      }),
    );
    expect(table.filterTypes().has('name')).toBe(false);
  });

  it('rejects sizes above the API maximum', () => {
    TestBed.configureTestingModule({});
    expect(() =>
      TestBed.runInInjectionContext(() =>
        injectDataTable<RecordRow>({
          mode: 'server',
          columns: COLUMNS,
          data: () => [],
          listContract: CONTRACT,
          pageSizes: [10, 50],
        }),
      ),
    ).toThrow(/listContract/);
  });

  it('uses the effective cursor and sorting, without announcing jumps to non-existent pages', () => {
    TestBed.configureTestingModule({});
    const table = TestBed.runInInjectionContext(() =>
      injectDataTable<RecordRow>({
        mode: 'server',
        columns: COLUMNS,
        data: () => [],
        listContract: CONTRACT,
      }),
    );
    expect(table.paging).toBe('cursor');
    expect(table.request().sorting).toEqual([{ id: 'id', desc: false }]);
    expect(() =>
      TestBed.runInInjectionContext(() =>
        injectDataTable<RecordRow>({
          mode: 'server',
          paging: 'pages',
          columns: COLUMNS,
          data: () => [],
          listContract: CONTRACT,
        }),
      ),
    ).toThrow(/listContract/);
  });
});
