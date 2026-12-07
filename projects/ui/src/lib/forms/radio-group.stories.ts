import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { Cpu as LucideCpu, Gauge as LucideGauge, Zap as LucideZap } from 'lucide';
import { WxField } from './field';
import { WxRadioGroup, type WxRadioOption } from './radio-group';

const VISIBILITY: WxRadioOption[] = [
  { value: 'private', label: 'Private', description: 'Only you can see it.' },
  { value: 'team', label: 'Team', description: 'Everyone in your organization.' },
  { value: 'public', label: 'Public link', description: 'Anyone with the link.', disabled: true },
];

const PERIODS: WxRadioOption[] = [
  { value: '24h', label: '24 h' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
];

const TIERS: WxRadioOption[] = [
  { value: 'standard', label: 'Standard', description: 'Best for most videos.', icon: LucideGauge },
  {
    value: 'fast',
    label: 'Fast',
    description: 'Results in minutes, higher cost.',
    icon: LucideZap,
  },
  { value: 'batch', label: 'Batch', description: 'Overnight, lowest cost.', icon: LucideCpu },
];

@Component({
  selector: 'story-radio-groups',
  imports: [JsonPipe, FormField, WxField, WxRadioGroup],
  template: `
    <div class="grid max-w-3xl gap-8">
      <wx-radio-group
        appearance="segmented"
        ariaLabel="Period"
        [options]="periods"
        [(value)]="period"
      />
      <wx-field label="Visibility" hint="You can change it later.">
        <wx-radio-group [formField]="fields.visibility" [options]="visibility" />
      </wx-field>
      <wx-field label="Processing tier">
        <wx-radio-group appearance="card" [formField]="fields.tier" [options]="tiers" />
      </wx-field>
      <pre data-testid="radio-value" class="m-0 text-xs">{{
        { period: period(), form: model() } | json
      }}</pre>
    </div>
  `,
})
class RadioGroups {
  protected readonly visibility = VISIBILITY;
  protected readonly periods = PERIODS;
  protected readonly tiers = TIERS;
  protected readonly period = signal<string | null>('7d');
  protected readonly model = signal<{ visibility: string | null; tier: string | null }>({
    visibility: 'private',
    tier: null,
  });
  protected readonly fields = form(this.model, (path) => required(path.tier));
}

/**
 * One option among a few with native radios: `list` (forms), `segmented`
 * (period, view) and `card` (options with icon and description). Signal Forms.
 */
const meta: Meta<RadioGroups> = {
  title: 'UI/Radio group',
  component: RadioGroups,
  parameters: { layout: 'padded' },
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<RadioGroups> = {};
