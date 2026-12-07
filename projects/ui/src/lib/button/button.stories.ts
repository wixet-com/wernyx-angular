import { signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxButton } from './button';

/*
 * HOW TO WRITE A STORY
 *
 * - `meta` (export default) describes the component: title in the side menu,
 *   controls to change its inputs and how to render it.
 * - Each `export const X: Story` is a story: the component in a specific state.
 * - `args` are the input values. In Storybook they can be changed live
 *   from the "Controls" panel.
 * - `render` returns a normal Angular template. It is needed because wxButton is
 *   an attribute on <button>, not its own tag.
 *
 * Icons by name ("plus", "save"…) work because .storybook/preview.ts
 * registers the ones in .storybook/icons.ts.
 */
const meta: Meta<WxButton> = {
  title: 'UI/Button',
  component: WxButton,
  // autodocs: generates the "Docs" page with the inputs table and all the stories
  tags: ['autodocs'],
  argTypes: {
    appearance: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'outline', 'ghost', 'danger'],
    },
    size: { control: 'inline-radio', options: ['s', 'm', 'l'] },
    iconStart: { control: 'select', options: [null, 'plus', 'save', 'upload', 'trash-2'] },
    iconEnd: { control: 'select', options: [null, 'arrow-right'] },
  },
  args: { appearance: 'primary', size: 'm', loading: false, iconStart: null, iconEnd: null },
  render: (args) => ({
    props: args,
    template: `
      <button wxButton [appearance]="appearance" [size]="size" [loading]="loading"
              [iconStart]="iconStart" [iconEnd]="iconEnd">Save changes</button>
    `,
  }),
};
export default meta;

type Story = StoryObj<WxButton>;

export const Primary: Story = {};

export const Secondary: Story = { args: { appearance: 'secondary' } };

export const Ghost: Story = { args: { appearance: 'ghost' } };

export const Danger: Story = { args: { appearance: 'danger', iconStart: 'trash-2' } };

export const WithIcons: Story = { args: { iconStart: 'upload', iconEnd: 'arrow-right' } };

/** No text inside → square. Always with aria-label (in development it warns if missing). */
export const IconOnly: Story = {
  render: () => ({
    template: `
      <div class="flex items-center gap-3">
        <button wxButton iconStart="plus" aria-label="Add"></button>
        <button wxButton appearance="secondary" iconStart="trash-2" aria-label="Delete"></button>
        <button wxButton appearance="ghost" iconStart="bell" aria-label="Notifications"></button>
        <button wxButton size="s" iconStart="plus" aria-label="Add"></button>
      </div>
    `,
  }),
};

export const Loading: Story = { args: { loading: true, iconStart: 'save' } };

/**
 * Try it: click several times in a row. While loading, clicks are ignored, so
 * the counter only goes up by 1. Focus is not lost (we do not use `disabled`).
 */
export const LoadingInteractive: Story = {
  render: () => {
    const loading = signal(false);
    const count = signal(0);
    const save = () => {
      count.update((c) => c + 1);
      loading.set(true);
      setTimeout(() => loading.set(false), 1500);
    };
    return {
      props: { loading, count, save },
      template: `
        <button wxButton iconStart="save" [loading]="loading()" (click)="save()">Save changes</button>
        <p class="mt-3 font-mono text-xs text-fg-muted">requests sent: {{ count() }}</p>
      `,
    };
  },
};

/** All the variants together, to compare at a glance. */
export const AllAppearances: Story = {
  render: () => ({
    template: `
      <div class="flex flex-wrap items-center gap-3">
        <button wxButton>Primary</button>
        <button wxButton appearance="secondary">Secondary</button>
        <button wxButton appearance="ghost">Ghost</button>
        <button wxButton appearance="danger">Danger</button>
        <button wxButton disabled>Disabled</button>
        <button wxButton loading>Loading</button>
        <button wxButton size="s" iconStart="plus">Small</button>
      </div>
    `,
  }),
};
