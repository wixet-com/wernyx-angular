import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxButton } from '../button/button';
import { WxField } from '../forms/field';
import { WxInput } from '../forms/input';
import { WxAuthLayout } from './auth-layout';

const meta: Meta<WxAuthLayout> = {
  title: 'UI/Auth layout',
  component: WxAuthLayout,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [moduleMetadata({ imports: [WxButton, WxField, WxInput] })],
};
export default meta;

type Story = StoryObj<WxAuthLayout>;

/** The brand panel only appears on desktop (lg); on phones only the form remains. */
export const SignIn: Story = {
  render: () => ({
    template: `
      <wx-auth-layout
        product="console"
        headline="AI services for your product, managed from a single place."
        [features]="['Upload videos directly to secure storage', 'Follow each analysis while it is processed', 'Download the results as CSV']"
      >
        <h1 class="m-0 text-2xl font-bold">Sign in</h1>
        <p class="m-0 mt-2 text-sm text-fg-muted">Access the Wernyx console.</p>
        <form class="mt-6 grid gap-4" (submit)="$event.preventDefault()">
          <wx-field label="Email"><input wxInput type="email" autocomplete="username" /></wx-field>
          <wx-field label="Password"><input wxInput type="password" autocomplete="current-password" /></wx-field>
          <button wxButton type="submit" size="l" class="mt-2 w-full">Sign in</button>
        </form>
        <ng-container wxAuthFooter>© Wixet · Secure sign-in</ng-container>
      </wx-auth-layout>
    `,
  }),
};
