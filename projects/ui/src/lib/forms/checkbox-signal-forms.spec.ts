import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { WxCheckbox } from './checkbox';
import { WxSwitch } from './switch';

@Component({
  imports: [FormField, WxCheckbox, WxSwitch],
  template: `
    <wx-checkbox [formField]="fields.checkbox">Receive updates</wx-checkbox>
    <button wxSwitch aria-label="Notifications" [formField]="fields.switch"></button>
  `,
})
class SignalFormsHost {
  readonly model = signal({ checkbox: false, switch: true });
  readonly locked = signal(false);
  readonly fields = form(this.model, (path) => disabled(path, () => this.locked()));
}

describe('checkbox controls with Signal Forms', () => {
  it('binds events, disabled and touched, and resets its state', async () => {
    const fixture = TestBed.createComponent(SignalFormsHost);
    await fixture.whenStable();
    const checkbox = fixture.nativeElement.querySelector(
      'input[type=checkbox]',
    ) as HTMLInputElement;
    const toggle = fixture.nativeElement.querySelector('button[role=switch]') as HTMLButtonElement;
    const host = fixture.componentInstance;

    expect(checkbox.checked).toBe(false);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(checkbox.disabled).toBe(false);

    checkbox.click();
    checkbox.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(host.model().checkbox).toBe(true);
    expect(host.fields.checkbox().dirty()).toBe(true);
    expect(host.fields.checkbox().touched()).toBe(true);
    host.fields.checkbox().focusBoundControl();
    expect(document.activeElement).toBe(checkbox);

    toggle.click();
    expect(host.model().switch).toBe(false);
    toggle.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(host.fields.switch().touched()).toBe(true);

    host.locked.set(true);
    await fixture.whenStable();
    expect(checkbox.disabled).toBe(true);
    expect(toggle.disabled).toBe(true);
    checkbox.click();
    toggle.click();
    expect(host.model()).toEqual({ checkbox: true, switch: false });

    host.locked.set(false);

    host.model.set({ checkbox: false, switch: true });
    host.fields().reset();
    await fixture.whenStable();
    expect(host.model().checkbox).toBe(false);
    expect(checkbox.checked).toBe(false);
    expect(host.fields.switch().touched()).toBe(false);
    expect(host.fields.checkbox().touched()).toBe(false);
    expect(host.fields.checkbox().dirty()).toBe(false);
    expect(toggle.disabled).toBe(false);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });
});
