import { Component, inject, signal } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxButton } from '../button/button';
import { WxDescriptionList } from '../description-list/description-list';
import { WxField } from '../forms/field';
import { WxInput } from '../forms/input';
import { WX_DRAWER } from './drawer';
import { WxDrawers } from './drawers';

@Component({
  selector: 'story-video-drawer',
  imports: [WX_DRAWER, WxButton, WxField, WxInput, WxDescriptionList],
  template: `
    <wx-drawer heading="Product demo.mp4" description="Uploaded on 3 Oct 2026">
      <dl wxDescriptionList>
        <div>
          <dt>Status</dt>
          <dd>Processed</dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>4 min 12 s</dd>
        </div>
        <div>
          <dt>Size</dt>
          <dd>182 MB</dd>
        </div>
      </dl>
      <wx-field label="Display name" class="mt-6">
        <input wxInput value="Product demo" />
      </wx-field>
      @for (line of filler; track $index) {
        <p class="text-sm text-fg-muted">
          Notes line {{ $index + 1 }}: long content scrolls inside the drawer.
        </p>
      }
      <div wxDrawerActions>
        <button wxButton appearance="outline" (click)="ref.close()">Cancel</button>
        <button wxButton (click)="ref.close('saved')">Save</button>
      </div>
    </wx-drawer>
  `,
})
class VideoDrawer {
  protected readonly ref = inject(DialogRef);
  protected readonly filler = Array.from({ length: 20 });
}

@Component({
  selector: 'story-drawers',
  imports: [WxButton],
  template: `
    <button wxButton (click)="open()">Open details</button>
    <p data-testid="drawer-result" class="text-sm text-fg-muted">Result: {{ result() }}</p>
  `,
})
class Drawers {
  private readonly drawers = inject(WxDrawers);
  protected readonly result = signal('—');

  protected async open(): Promise<void> {
    const result = await this.drawers.open<string>(VideoDrawer, { ariaLabel: 'Product demo.mp4' });
    this.result.set(result ?? 'cancelled');
  }
}

/**
 * Side panel to view or edit an item without leaving the page. Fixed header and
 * footer, scrolling content; full screen on phones.
 */
const meta: Meta<Drawers> = {
  title: 'UI/Drawer',
  component: Drawers,
  parameters: { layout: 'padded' },
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<Drawers> = {};
