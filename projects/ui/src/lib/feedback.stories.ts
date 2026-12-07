import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxButton } from './button/button';
import { WxEmptyState } from './empty-state/empty-state';
import { WX_SKELETON } from './skeleton/skeleton';
import { SearchX as LucideSearchX } from 'lucide';

/** Loading and empty states: what is shown while there is no content. */
const meta: Meta = {
  title: 'UI/Loading & empty',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [WxButton, WxEmptyState, WX_SKELETON] })],
};
export default meta;

type Story = StoryObj;

export const Skeleton: Story = {
  render: () => ({
    template: `
      <div role="status" aria-label="Loading" class="grid max-w-md gap-4 rounded-card border border-border bg-surface p-5">
        <div class="flex items-center gap-3">
          <wx-skeleton class="size-10 rounded-control" />
          <div class="flex-1"><wx-skeleton class="h-4 w-40" /><wx-skeleton class="mt-2 h-3 w-24" /></div>
        </div>
        <wx-skeleton class="h-3 w-full" />
        <wx-skeleton class="h-3 w-5/6" />
      </div>`,
  }),
};

export const EmptyState: Story = {
  render: () => ({
    template: `
      <wx-empty-state class="max-w-xl" heading="No collections yet" description="Create a collection to start uploading videos.">
        <button wxButton iconStart="plus">Create collection</button>
      </wx-empty-state>`,
  }),
};

export const NoResults: Story = {
  render: () => ({
    props: { icon: LucideSearchX },
    template: `<wx-empty-state class="max-w-xl" [icon]="icon" heading="No results" description="Try another filter." />`,
  }),
};

/** Skeleton paragraph with the lines preset. */
export const SkeletonLines: Story = {
  render: () => ({
    template: `
      <div role="status" aria-label="Loading" class="max-w-md rounded-card border border-border bg-surface p-5">
        <wx-skeleton class="h-5 w-48" />
        <wx-skeleton-lines class="mt-4" [lines]="4" />
      </div>`,
  }),
};

/**
 * [wxSkeleton] on the REAL content: the same markup works for loading and
 * loaded. With a sample text when the data does not exist yet.
 */
export const SkeletonOnContent: Story = {
  render: () => ({
    props: { loading: true, name: undefined as string | undefined },
    template: `
      <div class="grid max-w-md gap-4">
        <button wxButton appearance="outline" size="s" class="justify-self-start"
          (click)="loading = !loading; name = loading ? undefined : 'Interviews October'">
          {{ loading ? 'Finish loading' : 'Load again' }}
        </button>
        <article class="rounded-card border border-border bg-surface p-5" [attr.aria-busy]="loading">
          <h3 class="m-0 text-base font-bold" [wxSkeleton]="loading && 'Collection name'" data-testid="name">{{ name }}</h3>
          <p class="m-0 mt-2 text-sm text-fg-muted" [wxSkeleton]="loading">Videos from candidate interviews in October.</p>
          <p class="m-0 mt-4 text-xs text-fg-muted" [wxSkeleton]="loading">Created 3 Oct 2026</p>
        </article>
      </div>`,
  }),
};
