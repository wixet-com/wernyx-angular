import { Component } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WX_ACCORDION } from './accordion';

@Component({
  selector: 'story-accordion',
  imports: [WX_ACCORDION],
  template: `
    <div ngAccordionGroup wxAccordion [multiExpandable]="false" class="max-w-2xl">
      @for (item of faq; track item.q) {
        <h3>
          <button ngAccordionTrigger wxAccordionTrigger [panel]="panel" [expanded]="$first">
            {{ item.q }}
          </button>
        </h3>
        <div ngAccordionPanel wxAccordionPanel #panel="ngAccordionPanel">
          <ng-template ngAccordionContent
            ><p class="m-0">{{ item.a }}</p></ng-template
          >
        </div>
      }
    </div>
  `,
})
class Accordion {
  protected readonly faq = [
    { q: 'Which video formats are supported?', a: 'MP4, MOV and WebM up to 2 GB each.' },
    { q: 'How long does processing take?', a: 'Usually less than the length of the video.' },
    { q: 'Can I delete my data?', a: 'Yes. Deleting a collection removes its videos and results.' },
  ];
}

/** Angular Aria + styling: arrows between headers, Enter/Space opens and closes. */
const meta: Meta<Accordion> = {
  title: 'UI/Accordion',
  component: Accordion,
  parameters: { layout: 'padded' },
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<Accordion> = {};
