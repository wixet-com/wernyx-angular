import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxField } from '../forms/field';
import { WxCalendar } from './calendar';
import { WxDatePicker, WxDateRangePicker } from './date-picker';
import type { WxDateRange, WxIsoDate } from './date-utils';

@Component({
  selector: 'story-date-pickers',
  imports: [JsonPipe, FormField, WxField, WxCalendar, WxDatePicker, WxDateRangePicker],
  template: `
    <div class="grid max-w-3xl gap-8 sm:grid-cols-2">
      <div class="grid content-start gap-4">
        <wx-field label="Due date" hint="Required">
          <wx-date-picker [formField]="fields.due" />
        </wx-field>
        <wx-field label="Period">
          <wx-date-range-picker [formField]="fields.period" />
        </wx-field>
        <pre data-testid="dates-value" class="m-0 text-xs">{{ model() | json }}</pre>
      </div>
      <div>
        <h3 class="m-0 mb-2 text-sm font-semibold">Inline calendar (range)</h3>
        <wx-calendar selection="range" [(range)]="inline" />
      </div>
    </div>
  `,
})
class DatePickers {
  protected readonly model = signal<{ due: WxIsoDate | null; period: WxDateRange | null }>({
    due: null,
    period: null,
  });
  protected readonly fields = form(this.model, (path) => required(path.due));
  protected readonly inline = signal<WxDateRange | null>(null);
}

/**
 * Custom calendar (keyboard-accessible grid), date field and range field with
 * shortcuts. They work with Signal Forms ([formField]) and open a bottom sheet on a phone.
 */
const meta: Meta<DatePickers> = {
  title: 'UI/Date picker',
  component: DatePickers,
  parameters: { layout: 'padded' },
  // manual axe: run by e2e/components/date-picker.spec.ts (two at once collide)
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<DatePickers> = {};
