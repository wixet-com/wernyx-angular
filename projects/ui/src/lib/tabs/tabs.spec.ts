import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { WX_TABS } from './tabs';

@Component({
  imports: [WX_TABS],
  template: `
    <div ngTabs>
      <div ngTabList wxTabList selectedTab="first" aria-label="Example tabs">
        <button ngTab wxTab value="first">First</button>
        <button ngTab wxTab value="second">Second</button>
      </div>
      <div ngTabPanel wxTabPanel value="first">
        <ng-template ngTabContent>First content</ng-template>
      </div>
      <div ngTabPanel wxTabPanel value="second">
        <ng-template ngTabContent>Second content</ng-template>
      </div>
    </div>
  `,
})
class TabsHarness {}

describe('WxTabs', () => {
  it('selects tabs with click and arrow-key navigation', async () => {
    const fixture = TestBed.createComponent(TabsHarness);
    fixture.detectChanges();
    await fixture.whenStable();
    const buttons = fixture.nativeElement.querySelectorAll(
      '[role="tab"]',
    ) as NodeListOf<HTMLButtonElement>;
    expect(buttons.length).toBe(2);
    expect(buttons[0].getAttribute('aria-selected')).toBe('true');

    buttons[1].click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(buttons[1].getAttribute('aria-selected')).toBe('true');

    buttons[1].focus();
    buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(buttons[0].getAttribute('aria-selected')).toBe('true');
    fixture.destroy();
  });
});
