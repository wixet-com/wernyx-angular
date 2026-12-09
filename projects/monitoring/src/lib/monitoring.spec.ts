import '@angular/compiler';
import { ErrorHandler, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ErrorMonitor,
  injectErrorReport,
  provideErrorMonitoring,
  type ErrorMonitoringConfig,
  type ErrorReport,
  type ErrorReporter,
  isErrorCaptured,
  withoutQuery,
} from './monitoring';

function fakeReporter() {
  const reports: ErrorReport[] = [];
  const users: (string | null)[] = [];
  const reporter = {
    capture: vi.fn((report: ErrorReport) => void reports.push(report)),
    setUser: vi.fn((id: string | null) => void users.push(id)),
  } satisfies ErrorReporter;
  return { reporter, reports, users };
}

function setup(config: ErrorMonitoringConfig) {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection(), provideErrorMonitoring(() => config)],
  });
  return {
    handler: TestBed.inject(ErrorHandler),
    report: TestBed.runInInjectionContext(() => injectErrorReport()),
  };
}

describe('provideErrorMonitoring', () => {
  afterEach(() => vi.restoreAllMocks());

  it('logs uncaught errors as Angular does and reports them', () => {
    const console = vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined);
    const { reporter, reports } = fakeReporter();
    const { handler } = setup({ reporter });
    const error = new Error('boom');

    handler.handleError(error);

    expect(console).toHaveBeenCalled();
    expect(reports).toEqual([{ error, source: 'uncaught', tags: {} }]);
  });

  it('reports handled errors as reported, with the tags of their context', () => {
    const { reporter, reports } = fakeReporter();
    const { report } = setup({
      reporter,
      context: (error) =>
        error instanceof RangeError
          ? { tags: { 'api.code': 'internal' }, group: ['internal'] }
          : null,
    });

    report(new RangeError('500'));
    report(new Error('other'));

    expect(reports.map(({ source, tags, group }) => ({ source, tags, group }))).toEqual([
      { source: 'reported', tags: { 'api.code': 'internal' }, group: ['internal'] },
      { source: 'reported', tags: {}, group: undefined },
    ]);
  });

  it('leaves out ignored errors', () => {
    const { reporter, reports } = fakeReporter();
    const { report } = setup({ reporter, ignore: (error) => error instanceof TypeError });

    report(new TypeError('offline'));
    report(new Error('kept'));

    expect(reports.map((r) => (r.error as Error).message)).toEqual(['kept']);
  });

  it('queues reports until a lazy reporter loads, then sends them with the user', async () => {
    const { reporter, reports, users } = fakeReporter();
    let load!: (ready: ErrorReporter) => void;
    const user = signal<string | null>('u1');
    const { report } = setup({ reporter: new Promise((done) => (load = done)), user });
    TestBed.tick();

    report(new Error('early'));
    expect(reports).toEqual([]);

    load(reporter);
    await Promise.resolve();
    expect(users).toEqual(['u1']);
    expect(reports.map((r) => (r.error as Error).message)).toEqual(['early']);

    user.set(null);
    TestBed.tick();
    expect(users).toEqual(['u1', null]);
  });

  it('keeps at most 20 reports while the reporter loads', async () => {
    const { reporter, reports } = fakeReporter();
    let load!: (ready: ErrorReporter) => void;
    const { report } = setup({ reporter: new Promise((done) => (load = done)) });

    for (let i = 0; i < 25; i++) report(new Error(String(i)));
    load(reporter);
    await Promise.resolve();

    expect(reports).toHaveLength(20);
  });

  it('turns itself off if the reporter does not load', async () => {
    const console = vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined);
    const { report } = setup({ reporter: Promise.reject(new Error('blocked')) });
    report(new Error('lost'));
    await Promise.resolve();

    expect(console).toHaveBeenCalledWith(
      'Error monitoring is off: its reporter did not load.',
      expect.any(Error),
    );
    expect(() => report(new Error('after'))).not.toThrow();
  });

  it('never throws when the reporter fails, and says so once', () => {
    const console = vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined);
    const broken: ErrorReporter = {
      capture: () => {
        throw new Error('SDK broken');
      },
      setUser: () => undefined,
    };
    const { handler, report } = setup({ reporter: broken });

    expect(() => handler.handleError(new Error('one'))).not.toThrow();
    expect(() => report(new Error('two'))).not.toThrow();
    const warnings = console.mock.calls.filter(([message]) =>
      String(message).startsWith('Error monitoring failed'),
    );
    expect(warnings).toHaveLength(1);
  });

  it('reports nothing without a reporter, and injectErrorReport works without the provider', () => {
    const { handler } = setup({ reporter: null });
    vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined);
    expect(() => handler.handleError(new Error('dev'))).not.toThrow();
    expect(TestBed.inject(ErrorMonitor)).toBeInstanceOf(ErrorMonitor);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const report = TestBed.runInInjectionContext(() => injectErrorReport());
    expect(() => report(new Error('no monitoring'))).not.toThrow();
  });
});

describe('withoutQuery', () => {
  it('removes query strings and fragments', () => {
    expect(withoutQuery('https://app.test/users?f.last_name=Garcia#top')).toBe(
      'https://app.test/users',
    );
    expect(withoutQuery('/products/1#x')).toBe('/products/1');
    expect(withoutQuery('/products')).toBe('/products');
  });
});

describe('isErrorCaptured', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('knows the errors a monitor received, even ignored ones', () => {
    const ignored = new Error('ignored');
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideErrorMonitoring(() => ({ reporter: null, ignore: (error) => error === ignored })),
      ],
    });
    const report = TestBed.runInInjectionContext(() => injectErrorReport());
    const seen = new Error('seen');
    report(seen);
    report(ignored);
    expect(isErrorCaptured(seen)).toBe(true);
    expect(isErrorCaptured(ignored)).toBe(true);
    expect(isErrorCaptured(new Error('other'))).toBe(false);
    expect(isErrorCaptured('a string')).toBe(false);
  });
});
