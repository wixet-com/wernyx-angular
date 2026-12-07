import { Component, resource, signal } from '@angular/core';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { LANGUAGES, type User, fakeSearchUsers } from '../playground/story-fixtures';
import { WxAvatar } from '../avatar/avatar';
import { WxBadge } from '../badge/badge';
import { WxField } from '../forms/field';
import { WxCombobox } from './combobox';
import { WxHighlight } from './highlight';
import { WxOptionTemplate, WxSelectedTemplate } from './option-templates';
import { wxSearch } from './search-source';
import { WxIcon } from '../icon/icon';

/*
 * The remote case needs a "host" component: wxSearch() uses
 * resource() (or injectQuery in your app), and that can only be created inside a
 * component or service (injection context). It is exactly how you will use it
 * in your pages.
 */
@Component({
  selector: 'story-remote-owner',
  imports: [
    WxIcon,
    WxCombobox,
    WxField,
    WxAvatar,
    WxBadge,
    WxHighlight,
    WxOptionTemplate,
    WxSelectedTemplate,
  ],
  template: `
    <wx-field label="Owner" class="max-w-md">
      <wx-combobox
        [options]="owners"
        [toValue]="byId"
        [stringify]="byName"
        [disabledWhen]="isBlocked"
        [(value)]="ownerId"
        [(item)]="owner"
        placeholder="Search people by name or email"
      >
        <svg
          wxPrefix
          wxIcon="search"
          class="size-4 shrink-0 text-fg-muted"
          aria-hidden="true"
        ></svg>
        <ng-template [wxOption]="owners" let-user let-query="query">
          <wx-avatar [name]="user.name" size="s" />
          <span class="min-w-0 flex-1">
            <span class="block truncate"><wx-highlight [text]="user.name" [query]="query" /></span>
            <span class="block truncate text-xs text-fg-muted">{{ user.email }}</span>
          </span>
          <wx-badge [tone]="user.role === 'admin' ? 'brand' : 'neutral'">{{ user.role }}</wx-badge>
        </ng-template>
        <ng-template [wxSelected]="owners" let-user>
          <wx-avatar [name]="user.name" size="xs" /> <span class="truncate">{{ user.name }}</span>
        </ng-template>
      </wx-combobox>
    </wx-field>
    <p class="mt-3 font-mono text-xs text-fg-muted">
      value = {{ ownerId() }} · item = {{ owner()?.name ?? 'null' }}
    </p>
  `,
})
class RemoteOwnerStory {
  protected readonly ownerId = signal<number | null>(null);
  protected readonly owner = signal<User | null>(null);
  protected readonly byId = (user: User) => user.id;
  protected readonly byName = (user: User) => user.name;
  protected readonly isBlocked = (user: User) => !!user.blocked;

  protected readonly owners = wxSearch(({ query, enabled }) => {
    const users = resource({
      params: () => (enabled() ? { q: query() } : undefined),
      loader: ({ params, abortSignal }) => fakeSearchUsers(params.q, abortSignal),
    });
    return {
      options: () => users.value(),
      loading: () => users.isLoading(),
      error: () => users.error(),
    };
  });
}

/** A search that always fails, to see the error state. */
@Component({
  selector: 'story-remote-error',
  imports: [WxCombobox, WxField],
  template: `
    <wx-field label="Owner" class="max-w-md">
      <wx-combobox [options]="owners" placeholder="Open me" />
    </wx-field>
  `,
})
class RemoteErrorStory {
  protected readonly owners = wxSearch<string>(({ query, enabled }) => {
    const users = resource({
      params: () => (enabled() ? { q: query() } : undefined),
      loader: () => Promise.reject(new Error('500 Internal Server Error')),
    });
    return {
      options: () => users.value(),
      loading: () => users.isLoading(),
      error: () => users.error(),
    };
  });
}

const meta: Meta = {
  title: 'UI/Combobox',
  decorators: [
    moduleMetadata({ imports: [WxCombobox, WxField, RemoteOwnerStory, RemoteErrorStory] }),
  ],
  tags: ['autodocs'],
  parameters: { docs: { story: { height: '420px' } } },
};
export default meta;

type Story = StoryObj;

/** Local with strings: the component filters, ignoring accents and case ("espa" → Español). */
export const Local: Story = {
  render: () => ({
    props: { languages: LANGUAGES, value: null },
    template: `
      <wx-field label="Language" class="max-w-xs">
        <wx-combobox [options]="languages" [(value)]="value" placeholder="Search a language" />
      </wx-field>
      <p class="mt-3 font-mono text-xs text-fg-muted">value = {{ value }}</p>
    `,
  }),
};

/**
 * Remote with wxSearch(): searches with "" on open, 300 ms debounce while typing,
 * templates with avatar and role, and a disabled option (Jorge Ruiz).
 */
export const Remote: Story = {
  render: () => ({ template: `<story-remote-owner />` }),
};

/** The API fails: the panel says "Could not load the options" (and so does the screen reader). */
export const RemoteError: Story = {
  render: () => ({ template: `<story-remote-error />` }),
};
