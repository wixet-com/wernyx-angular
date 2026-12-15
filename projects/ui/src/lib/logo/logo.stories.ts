import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxLogo } from './logo';

const meta: Meta<WxLogo> = {
  title: 'UI/Logo',
  component: WxLogo,
  tags: ['autodocs'],
  args: { brand: 'Wernyx', product: 'console', compact: false },
};
export default meta;

type Story = StoryObj<WxLogo>;

export const WithProduct: Story = {};

export const BrandOnly: Story = { args: { product: undefined } };

export const CustomBrandName: Story = { args: { brand: 'Acme' } };

/** Only the symbol (narrow bars, favicon); the name remains for the screen reader. */
export const Compact: Story = { args: { compact: true } };
