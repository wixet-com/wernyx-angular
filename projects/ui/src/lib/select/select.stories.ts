import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { COUNTRIES, type Country } from '../playground/story-fixtures';
import { WxField } from '../forms/field';
import { WxOptionTemplate, WxSelectedTemplate } from './option-templates';
import { WxSelect } from './select';

// Functions passed to [toValue] and [stringify]
const byCode = (country: Country) => country.code;
const byName = (country: Country) => country.name;

const meta: Meta<WxSelect<Country, string>> = {
  title: 'UI/Select',
  component: WxSelect,
  decorators: [
    moduleMetadata({ imports: [WxSelect, WxField, WxOptionTemplate, WxSelectedTemplate] }),
  ],
  tags: ['autodocs'],
  parameters: {
    // The dropdown needs room below to be visible inside the story frame
    docs: { story: { height: '420px' } },
  },
};
export default meta;

type Story = StoryObj<WxSelect<Country, string>>;

/** The minimum: options, which value to store and which text to show. */
export const Basic: Story = {
  render: () => ({
    props: { countries: COUNTRIES, byCode, byName, value: null },
    template: `
      <wx-field label="Country" class="max-w-xs">
        <wx-select [options]="countries" [toValue]="byCode" [stringify]="byName" [(value)]="value" />
      </wx-field>
      <p class="mt-3 font-mono text-xs text-fg-muted">value = {{ value }}</p>
    `,
  }),
};

/** With templates: the flag in each option and in the selection. */
export const WithTemplates: Story = {
  render: () => ({
    props: { countries: COUNTRIES, byCode, byName, value: 'ES' },
    template: `
      <wx-field label="Country" class="max-w-xs">
        <wx-select [options]="countries" [toValue]="byCode" [stringify]="byName" [(value)]="value">
          <ng-template [wxOption]="countries" let-country>
            <span aria-hidden="true">{{ country.flag }}</span> {{ country.name }}
          </ng-template>
          <ng-template [wxSelected]="countries" let-country>
            <span aria-hidden="true">{{ country.flag }}</span> {{ country.name }}
          </ng-template>
        </wx-select>
      </wx-field>
    `,
  }),
};

/** Options coming from an API: `loading` shows the indicator and "Loading…". */
export const Loading: Story = {
  render: () => ({
    props: { byCode, byName },
    template: `
      <wx-field label="Country" class="max-w-xs">
        <wx-select [options]="[]" [toValue]="byCode" [stringify]="byName" loading />
      </wx-field>
    `,
  }),
};

export const Disabled: Story = {
  render: () => ({
    props: { countries: COUNTRIES, byCode, byName },
    template: `
      <wx-field label="Country" class="max-w-xs">
        <wx-select [options]="countries" [toValue]="byCode" [stringify]="byName" value="PT" disabled />
      </wx-field>
    `,
  }),
};

export const Small: Story = {
  render: () => ({
    props: { countries: COUNTRIES, byCode, byName },
    template: `
      <wx-field label="Country" class="max-w-xs">
        <wx-select [options]="countries" [toValue]="byCode" [stringify]="byName" size="s" />
      </wx-field>
    `,
  }),
};
