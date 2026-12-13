/*
 * Public API of @wernyx/ui (main entry point).
 *
 * Pieces with heavy dependencies go in separate entry points, so that an app that
 * does not use them neither has to install nor load them:
 *   @wernyx/ui/chart       ← echarts
 *   @wernyx/ui/data-table  ← @tanstack/angular-table
 */

// Language and texts
export * from './lib/i18n';

// Components
export * from './lib/button/button';
export * from './lib/badge/badge';
export * from './lib/card/card';
export * from './lib/status/status';
export * from './lib/notification/notification';
export * from './lib/forms';
export * from './lib/tabs/tabs';
export * from './lib/menu/menu';
export * from './lib/dialog/dialog';
export * from './lib/auth-layout/auth-layout';
export * from './lib/sign-in/auth-port';
export * from './lib/sign-in/sign-in';
export * from './lib/avatar/avatar';
export * from './lib/select';
export * from './lib/select/text-match';
export * from './lib/theme/theme';
export * from './lib/media/media-query';

// Deployments: a tab left open on a previous build
export * from './lib/stale-build/stale-build';
export * from './lib/progress/progress';
export * from './lib/files/input-files';
export * from './lib/files/file';
export * from './lib/files/file-size';
export * from './lib/page-header/page-header';
export * from './lib/skeleton/skeleton';
export * from './lib/empty-state/empty-state';
export * from './lib/list/list';
export * from './lib/logo/logo';
export * from './lib/language-switch/language-switch';
export * from './lib/dialog/dialog-options';
export * from './lib/dialog/confirm-dialog';
export * from './lib/dialog/prompt-dialog';
export * from './lib/dialog/dialogs';
export * from './lib/toast/toaster';
export * from './lib/toast/toaster-outlet';
export * from './lib/table/table';
export * from './lib/tooltip/tooltip';
export * from './lib/description-list/description-list';
export * from './lib/copy-button/copy-button';
export * from './lib/breadcrumbs/breadcrumbs';
export * from './lib/refresh/refresh';
export * from './lib/resource-header/resource-header';
export * from './lib/icon/icon';
export * from './lib/popover/popover';
export * from './lib/popover/popovers';
export * from './lib/date';
export * from './lib/kpi/kpi';
export * from './lib/drawer/drawer';
export * from './lib/drawer/drawers';
export * from './lib/accordion/accordion';
export * from './lib/stepper/stepper';
export * from './lib/code-block/code-block';
