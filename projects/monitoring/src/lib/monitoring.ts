import {
  DestroyRef,
  ErrorHandler,
  Injectable,
  InjectionToken,
  effect,
  inject,
  makeEnvironmentProviders,
  provideBrowserGlobalErrorListeners,
  provideEnvironmentInitializer,
  type EnvironmentProviders,
} from '@angular/core';

/** Searchable labels of a report: low-risk values such as an error code, a status or a request id. */
export type ErrorTags = Readonly<Record<string, string>>;

/** What a report adds to the error itself. */
export interface ErrorContext {
  readonly tags?: ErrorTags;
  /**
   * Reports with the same group are one issue in the monitoring service, whatever their stack trace.
   * Leave it out to let the service group them.
   */
  readonly group?: readonly string[];
}

/**
 * How the error arrived:
 * - `uncaught`: nobody handled it (Angular's `ErrorHandler`, which with the global listeners also
 *   receives window errors and unhandled promise rejections);
 * - `reported`: the app caught it, showed something to the user, and reports it anyway because it
 *   was not expected (`injectErrorReport`).
 */
export type ErrorSource = 'uncaught' | 'reported';

export interface ErrorReport {
  readonly error: unknown;
  readonly source: ErrorSource;
  readonly tags: ErrorTags;
  readonly group?: readonly string[];
}

/**
 * Port to an error monitoring service. The app writes the adapter for its provider, so the library
 * never depends on an SDK (an example for Sentry: reference/frontend/src/app/sentry-reporter.ts in wernyx-starter).
 */
export interface ErrorReporter {
  capture(report: ErrorReport): void;
  /** An opaque id of the signed-in user, or null. Never an email or a name. */
  setUser(id: string | null): void;
}

export interface ErrorMonitoringConfig {
  /**
   * The adapter, or a promise of it so the SDK is loaded apart from the initial bundle. Reports made
   * before it resolves are kept (up to 20) and sent once it does. Null disables reporting (for
   * example, in development); errors are still logged to the console.
   */
  readonly reporter: ErrorReporter | Promise<ErrorReporter> | null;
  /** Errors that are not reported (they are still logged). */
  readonly ignore?: (error: unknown) => boolean;
  /** Tags for an error, such as `apiErrorContext` from `@wernyx/api`. */
  readonly context?: (error: unknown) => ErrorContext | null;
  /**
   * The signed-in user's opaque id, read in a reactive context: when it changes, the adapter is told.
   * For example `() => auth.user()?.id ?? null`. Leave it out to send no user.
   */
  readonly user?: () => string | null;
}

const MONITORING_CONFIG = new InjectionToken<() => ErrorMonitoringConfig>('MONITORING_CONFIG');

/** Reports made before an asynchronous reporter resolves. */
const QUEUE_LIMIT = 20;

/** Errors an `ErrorMonitor` has received, for `isErrorCaptured`. */
const captured = new WeakSet<object>();

/** Sends errors to the configured reporter. Provided by `provideErrorMonitoring`. */
@Injectable()
export class ErrorMonitor {
  private readonly config = inject(MONITORING_CONFIG)();
  private reporter: ErrorReporter | null = null;
  private queue: ErrorReport[] | null = null;
  private user: string | null = null;
  private failed = false;

  constructor() {
    const reporter = this.config.reporter;
    if (reporter instanceof Promise) {
      this.queue = [];
      let destroyed = false;
      inject(DestroyRef).onDestroy(() => (destroyed = true));
      reporter.then(
        (ready) => {
          if (destroyed) return;
          this.reporter = ready;
          const queued = this.queue ?? [];
          this.queue = null;
          this.call(() => ready.setUser(this.user));
          for (const report of queued) this.call(() => ready.capture(report));
        },
        (error: unknown) => {
          this.queue = null;
          console.error('Error monitoring is off: its reporter did not load.', error);
        },
      );
    } else {
      this.reporter = reporter;
    }

    const user = this.config.user;
    if (user) {
      effect(() => {
        this.user = user();
        const ready = this.reporter;
        if (ready) this.call(() => ready.setUser(this.user));
      });
    }
  }

  /** Reports an error unless the configuration ignores it. Never throws. */
  capture(error: unknown, source: ErrorSource): void {
    if (typeof error === 'object' && error !== null) captured.add(error);
    if (this.config.ignore?.(error)) return;
    let context: ErrorContext | null = null;
    try {
      context = this.config.context?.(error) ?? null;
    } catch (failure) {
      this.fail(failure);
    }
    const report: ErrorReport = {
      error,
      source,
      tags: context?.tags ?? {},
      ...(context?.group ? { group: context.group } : {}),
    };
    if (this.reporter) {
      const ready = this.reporter;
      this.call(() => ready.capture(report));
    } else if (this.queue && this.queue.length < QUEUE_LIMIT) {
      this.queue.push(report);
    }
  }

  /** A broken reporter must not break the app or hide the original error. */
  private call(action: () => void): void {
    try {
      action();
    } catch (failure) {
      this.fail(failure);
    }
  }

  private fail(failure: unknown): void {
    if (this.failed) return;
    this.failed = true;
    console.error(
      'Error monitoring failed; the error was logged but may not have been reported.',
      failure,
    );
  }
}

/** Angular's handler (it logs to the console) that also reports the error. */
@Injectable()
export class MonitoringErrorHandler extends ErrorHandler {
  private readonly monitor = inject(ErrorMonitor);

  override handleError(error: unknown): void {
    super.handleError(error);
    this.monitor.capture(error, 'uncaught');
  }
}

/**
 * Reports uncaught errors: Angular's, and through `provideBrowserGlobalErrorListeners`, window
 * errors and unhandled promise rejections. The factory runs in an injection context.
 *
 * ```ts
 * provideErrorMonitoring(() => {
 *   const auth = inject(WxAuthSession);
 *   return {
 *     reporter: import('./sentry-reporter').then((m) => m.sentryReporter({ dsn })),
 *     context: apiErrorContext,
 *     user: () => auth.user()?.id ?? null,
 *   };
 * })
 * ```
 */
export function provideErrorMonitoring(config: () => ErrorMonitoringConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: MONITORING_CONFIG, useValue: config },
    ErrorMonitor,
    { provide: ErrorHandler, useClass: MonitoringErrorHandler },
    provideBrowserGlobalErrorListeners(),
    // Created at start-up, so the reporter starts loading and the user is followed from the beginning.
    provideEnvironmentInitializer(() => inject(ErrorMonitor)),
  ]);
}

/**
 * For errors the app handles but did not expect (a `5xx` shown as a message, a failed save):
 * reports them as `reported`. Without `provideErrorMonitoring` it does nothing.
 */
export function injectErrorReport(): (error: unknown) => void {
  const monitor = inject(ErrorMonitor, { optional: true });
  return (error) => monitor?.capture(error, 'reported');
}

/**
 * Whether an `ErrorMonitor` already received this error (reported, queued or ignored). For the
 * `catch` of `bootstrapApplication`: Angular gives some start-up errors to the `ErrorHandler` before
 * rejecting (a root component that cannot be created) and others not (a provider that throws while
 * the injector is created), so main.ts reports only those nobody received. Always false for values
 * that are not objects.
 */
export function isErrorCaptured(error: unknown): boolean {
  return typeof error === 'object' && error !== null && captured.has(error);
}

/**
 * Removes the query string and the fragment from a URL. Adapters apply it to every URL they send
 * (page, navigations, requests): apps keep filters and searches there (`/users?f.last_name=…`), which
 * can be personal data.
 */
export function withoutQuery(url: string): string {
  const end = url.search(/[?#]/);
  return end === -1 ? url : url.slice(0, end);
}
