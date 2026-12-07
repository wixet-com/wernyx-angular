import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { WxCombobox } from './combobox';
import { WxSelect } from './select';

@Component({
  imports: [WxSelect, WxCombobox],
  template: `
    <wx-select ariaLabel="Select" [options]="options" />
    <wx-combobox ariaLabel="Combobox" [options]="options" />
  `,
})
class IconHost {
  readonly options = ['one'];
}

describe('wx-select and wx-combobox icons', () => {
  it('renders the decorative SVG icons of the trigger', () => {
    const fixture = TestBed.createComponent(IconHost);
    fixture.detectChanges();

    const icons = fixture.nativeElement.querySelectorAll('svg[aria-hidden="true"]');
    expect(icons).toHaveLength(2);
    for (const icon of icons) {
      expect(icon.childElementCount).toBeGreaterThan(0);
    }
  });
});
