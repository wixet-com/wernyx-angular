/*
 * Public API of @wernyx/monitoring: provider-independent error reporting. It names no provider: each
 * app connects the `ErrorReporter` port to its own (for Sentry, reference/frontend/src/app/sentry-reporter.ts in wernyx-starter).
 */
export * from './lib/monitoring';
