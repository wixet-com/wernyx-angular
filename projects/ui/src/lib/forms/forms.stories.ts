import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { WxCheckbox } from './checkbox';
import { WxField } from './field';
import { WxInput } from './input';
import { WxNativeSelect } from './native-select';
import { WxPasswordToggle } from './password-toggle';
import { WxSwitch } from './switch';

/*
 * Several small form pieces in a single file. A `title` with "/"
 * creates folders in the Storybook side menu: UI → Forms → …
 */
const meta: Meta = {
  title: 'UI/Forms',
  decorators: [
    moduleMetadata({
      imports: [WxField, WxInput, WxCheckbox, WxSwitch, WxNativeSelect, WxPasswordToggle],
    }),
  ],
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj;

export const Field: Story = {
  render: () => ({
    template: `
      <wx-field label="Analysis name" hint="Visible only inside your organization" class="max-w-sm">
        <input wxInput placeholder="Interview September" />
      </wx-field>
    `,
  }),
};

/** The error is linked with aria-describedby: the screen reader reads it on entering the field. */
export const FieldWithError: Story = {
  render: () => ({
    template: `
      <wx-field label="Email" error="This email is already in use" class="max-w-sm">
        <input wxInput type="email" value="john@example.com" />
      </wx-field>
    `,
  }),
};

export const Textarea: Story = {
  render: () => ({
    template: `
      <wx-field label="Notes" class="max-w-sm">
        <textarea wxInput rows="3" placeholder="Add context…"></textarea>
      </wx-field>
    `,
  }),
};

export const CheckboxAndSwitch: Story = {
  // props: values used by the template. [(checked)] works with plain properties.
  render: () => ({
    props: { keep: true, notify: false },
    template: `
      <div class="grid gap-4">
        <wx-checkbox [(checked)]="keep">Keep the video after processing</wx-checkbox>
        <label class="inline-flex items-center gap-3 text-sm text-fg">
          <button wxSwitch [(checked)]="notify"></button> Notify me when it finishes
        </label>
        <p class="m-0 font-mono text-xs text-fg-muted">keep={{ keep }} · notify={{ notify }}</p>
      </div>
    `,
  }),
};

/** Native select for short, fixed lists (filters). On mobile it opens the system picker. */
export const NativeSelect: Story = {
  render: () => ({
    template: `
      <wx-field label="Status" class="max-w-xs">
        <select wxNativeSelect>
          <option value="">All</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
        </select>
      </wx-field>
    `,
  }),
};

/** "Eye" to show the password: changes the type of the native input. */
export const Password: Story = {
  render: () => ({
    template: `
      <wx-field label="Password" class="max-w-sm">
        <div class="relative">
          <input wxInput #pwd type="password" value="secret-value" class="pr-11" />
          <button [wxPasswordToggle]="pwd"></button>
        </div>
      </wx-field>
    `,
  }),
};
