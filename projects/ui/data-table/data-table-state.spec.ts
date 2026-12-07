// @vitest-environment jsdom
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { injectDataTable, wxColumns, type WxDataTableOptions } from './data-table-state';

interface Person {
  id: string;
  name: string;
  age: number;
  role: 'admin' | 'viewer';
  joined: string;
  active: boolean;
}

const PEOPLE: Person[] = [
  {
    id: '1',
    name: 'José Pérez',
    age: 34,
    role: 'admin',
    joined: '2026-01-10T09:00:00',
    active: true,
  },
  {
    id: '2',
    name: 'Ana Gómez',
    age: 28,
    role: 'viewer',
    joined: '2026-02-03T23:30:00',
    active: false,
  },
  {
    id: '3',
    name: 'Luis Ruiz',
    age: 45,
    role: 'viewer',
    joined: '2026-02-05T08:00:00',
    active: true,
  },
  {
    id: '4',
    name: 'Marta Gil',
    age: 51,
    role: 'admin',
    joined: '2026-03-20T12:00:00',
    active: true,
  },
];

const col = wxColumns<Person>();
const COLUMNS = [
  col.accessor('name', { header: 'Name', meta: { filter: { type: 'text' } } }),
  col.accessor('age', { header: 'Age', meta: { filter: { type: 'number' }, align: 'end' } }),
  col.accessor('role', { header: 'Role', meta: { filter: { type: 'multiSelect' } } }),
  col.accessor('joined', { header: 'Joined', meta: { filter: { type: 'date' } } }),
  col.accessor('active', { header: 'Active', meta: { filter: { type: 'boolean' } } }),
];

function create(options: Partial<WxDataTableOptions<Person>> = {}) {
  TestBed.configureTestingModule({});
  const dt = TestBed.runInInjectionContext(() =>
    injectDataTable<Person>({
      columns: COLUMNS,
      data: () => PEOPLE,
      getRowId: (person) => person.id,
      ...options,
    }),
  );
  TestBed.tick();
  return dt;
}

/**
 * The rows after applying the state. TanStack receives the signal state in the
 * next Angular cycle (as in a template), hence the tick().
 */
const names = (dt: ReturnType<typeof injectDataTable<Person>>) => {
  TestBed.tick();
  return dt.table.getRowModel().rows.map((row) => row.original.name);
};

describe('injectDataTable', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('local: filters by each type (accent-insensitive text, number, multiple values, dates, yes/no)', () => {
    const dt = create();
    dt.setFilter('name', 'jose');
    expect(names(dt)).toEqual(['José Pérez']);

    dt.clearFilters();
    dt.setFilter('age', [30, 50]);
    expect(names(dt)).toEqual(['José Pérez', 'Luis Ruiz']);

    dt.setFilters([
      { id: 'role', value: ['viewer'] },
      { id: 'joined', value: { from: '2026-02-03', to: '2026-02-03' } },
    ]);
    // Ana joined on February 3rd at 23:30 (local time): it counts as that day.
    expect(names(dt)).toEqual(['Ana Gómez']);

    dt.setFilters([{ id: 'active', value: false }]);
    expect(names(dt)).toEqual(['Ana Gómez']);
    expect(dt.resultCount()).toBe(1);
  });

  it('an empty filter is removed instead of stored', () => {
    const dt = create();
    dt.setFilter('name', '  ');
    dt.setFilter('role', []);
    dt.setFilter('age', [null, null]);
    expect(dt.filters()).toEqual([]);
    expect(dt.hasFilters()).toBe(false);
  });

  it('local: sorts (also by several columns) and paginates; filtering goes back to the first page', () => {
    const dt = create({ pageSize: 2 });
    dt.table.setSorting([{ id: 'age', desc: true }]);
    expect(names(dt)).toEqual(['Marta Gil', 'Luis Ruiz']);

    dt.nextPage();
    TestBed.tick();
    expect(dt.pagination().pageIndex).toBe(1);
    expect(names(dt)).toEqual(['José Pérez', 'Ana Gómez']);
    expect(dt.canNextPage()).toBe(false);

    dt.setFilter('role', ['admin']);
    TestBed.tick();
    expect(dt.pagination().pageIndex).toBe(0);
    expect(names(dt)).toEqual(['Marta Gil', 'José Pérez']);
  });

  it('server: does not process the rows and exposes the request for the API', () => {
    const page = signal(PEOPLE.slice(0, 2));
    const dt = create({ mode: 'server', data: () => page(), rowCount: () => 40, pageSize: 2 });
    dt.table.setSorting([{ id: 'name', desc: false }]);
    dt.setFilter('role', ['admin']);
    expect(names(dt)).toEqual(['José Pérez', 'Ana Gómez']); // as they arrive
    expect(dt.request()).toEqual({
      sorting: [{ id: 'name', desc: false }],
      filters: { role: ['admin'] },
      pageIndex: 0,
      pageSize: 2,
      cursor: null,
    });
    TestBed.tick();
    expect(dt.table.getPageCount()).toBe(20);
    dt.nextPage();
    expect(dt.request().pageIndex).toBe(1);
  });

  it('server + cursor: remembers the cursors to go back and starts over when filtering', () => {
    const next = signal<string | null>('c2');
    const dt = create({ mode: 'server', paging: 'cursor', nextCursor: () => next() });
    expect(dt.canPreviousPage()).toBe(false);
    dt.nextPage();
    expect(dt.request().cursor).toBe('c2');
    next.set('c3');
    dt.nextPage();
    expect(dt.request().cursor).toBe('c3');
    next.set(null);
    expect(dt.canNextPage()).toBe(false);

    dt.previousPage();
    expect(dt.request().cursor).toBe('c2');

    dt.setFilter('name', 'ana');
    expect(dt.request()).toMatchObject({ cursor: null, pageIndex: 0 });
    expect(dt.canPreviousPage()).toBe(false);
  });

  it('selection by id, including rows no longer shown', () => {
    const dt = create({ selectable: true, pageSize: 2 });
    dt.table.getRowModel().rows[0].toggleSelected(true);
    dt.nextPage();
    TestBed.tick();
    dt.table.getRowModel().rows[0].toggleSelected(true);
    expect(dt.selectedIds().sort()).toEqual(['1', '3']);
    dt.clearSelection();
    expect(dt.selectedIds()).toEqual([]);
  });
});

@Component({ selector: 'test-people', template: '' })
class PeoplePage {
  readonly dt = injectDataTable<Person>({
    columns: COLUMNS,
    data: () => PEOPLE,
    getRowId: (person) => person.id,
    pageSize: 2,
    url: true,
  });
}

describe('injectDataTable with the URL', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('reads the initial state from the URL and keeps it up to date', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'people', component: PeoplePage }])],
    });
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/people?sort=-age&f.role=admin', PeoplePage);
    const router = TestBed.inject(Router);

    expect(page.dt.sorting()).toEqual([{ id: 'age', desc: true }]);
    expect(names(page.dt)).toEqual(['Marta Gil', 'José Pérez']);

    page.dt.setFilter('name', 'marta');
    TestBed.tick();
    await harness.fixture.whenStable();
    expect(router.url).toBe('/people?sort=-age&f.role=admin&f.name=marta');

    // A link to the same page with other filters changes the table.
    await harness.navigateByUrl('/people?f.age=40..');
    TestBed.tick();
    expect(page.dt.filters()).toEqual([{ id: 'age', value: [40, null] }]);
    expect(page.dt.sorting()).toEqual([]);
  });
});
