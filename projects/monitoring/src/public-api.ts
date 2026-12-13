/*
 * Public API of @wernyx/monitoring: provider-independent error reporting. It names no provider: each
 * app connects the `ErrorReporter` port to its own (apps/example/src/app/sentry-reporter.ts).
 */
export * from './lib/monitoring';
