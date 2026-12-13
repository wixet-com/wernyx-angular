import '@angular/compiler';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18n } from '@wernyx/ui';
import { textFitsLength } from './data-table-filters';
import { WxFilterPopover, type WxFilterField } from './filter-panels';

const FIELD: WxFilterField = {
  id: 'first_name',
  label: 'First name',
  type: 'text',
  options: [],
  value: undefined,
  minLength: 3,
  maxLength: 100,
};

function render(field: WxFilterField = FIELD) {
  const close = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: DIALOG_DATA, useValue: field },
      { provide: DialogRef, useValue: { close } },
    ],
  });
  TestBed.inject(I18n).setLocale('en');
  const fixture = TestBed.createComponent(WxFilterPopover);
  fixture.detectChanges();
  const element: HTMLElement = fixture.nativeElement;
  const input = element.querySelector<HTMLInputElement>('input[type="search"]')!;
  const apply = [...element.querySelectorAll<HTMLButtonElement>('button')].find(
    (button) => button.textContent?.trim() === 'Apply',
  )!;
  const type = async (text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  return { fixture, element, input, apply, close, type };
}

describe('text filter length bounds', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('counts characters after trimming; empty always fits because it removes the filter', () => {
    expect(textFitsLength('', { minLength: 3 })).toBe(true);
    expect(textFitsLength('  an ', { minLength: 3 })).toBe(false);
    expect(textFitsLength(' Ana ', { minLength: 3 })).toBe(true);
    expect(textFitsLength('José', { minLength: 3, maxLength: 4 })).toBe(true);
    expect(textFitsLength('Josefa', { maxLength: 4 })).toBe(false);
  });

  it('explains the minimum and does not apply a shorter term', async () => {
    const { element, input, apply, close, type } = render();
    const hint = element.querySelector(`#${input.getAttribute('aria-describedby')}`);
    expect(hint?.textContent?.trim()).toBe('At least 3 characters');
    expect(input.getAttribute('maxlength')).toBe('100');

    await type('An');
    expect(apply.disabled).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(close).not.toHaveBeenCalled();

    await type('Ana');
    expect(apply.disabled).toBe(false);
    apply.click();
    expect(close).toHaveBeenCalledWith({ value: 'Ana' });
  });

  it('shows no hint when any non-empty term is accepted', () => {
    const { input } = render({ ...FIELD, minLength: undefined, maxLength: undefined });
    expect(input.hasAttribute('aria-describedby')).toBe(false);
    expect(input.hasAttribute('maxlength')).toBe(false);
  });
});
