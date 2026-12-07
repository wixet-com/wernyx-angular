import { Component, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxButton } from '../button/button';
import { WxStepper, type WxStep } from './stepper';

@Component({
  selector: 'story-stepper',
  imports: [WxStepper, WxButton],
  template: `
    <div class="grid max-w-4xl gap-6">
      <wx-stepper [steps]="steps" [(current)]="step" label="Import progress" />
      <p data-testid="step-content" class="m-0 text-sm">Content of “{{ steps[step()].label }}”</p>
      <div class="flex gap-2">
        <button
          wxButton
          appearance="outline"
          [disabled]="step() === 0"
          (click)="step.set(step() - 1)"
        >
          Back
        </button>
        <button wxButton [disabled]="step() === steps.length - 1" (click)="step.set(step() + 1)">
          Continue
        </button>
      </div>
    </div>
  `,
})
class Stepper {
  protected readonly steps: WxStep[] = [
    { label: 'Source', description: 'Where the videos are' },
    { label: 'Settings', description: 'Language and tier' },
    { label: 'Review', description: 'Check before starting' },
    { label: 'Import' },
  ];
  protected readonly step = signal(1);
}

/** Where you are in a multi-step process. Going back to a completed step = clicking it. */
const meta: Meta<Stepper> = {
  title: 'UI/Stepper',
  component: Stepper,
  parameters: { layout: 'padded' },
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<Stepper> = {};
