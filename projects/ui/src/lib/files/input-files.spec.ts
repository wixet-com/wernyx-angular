import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { WxInputFiles } from './input-files';

@Component({
  imports: [WxInputFiles],
  template: `
    <wx-input-files
      label="Select videos"
      accept="video/*"
      multiple
      hint="Up to 5 GB"
      [disabled]="disabled()"
      (filesChange)="received.push($event)"
    />
  `,
})
class Host {
  readonly disabled = signal(false);
  readonly received: File[][] = [];
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const input = fixture.nativeElement.querySelector('input[type=file]') as HTMLInputElement;
  return { fixture, input, host: fixture.componentInstance };
}

function choose(input: HTMLInputElement, files: File[]) {
  const transfer = new DataTransfer();
  files.forEach((file) => transfer.items.add(file));
  input.files = transfer.files;
  input.dispatchEvent(new Event('change'));
}

describe('WxInputFiles', () => {
  it('is a native file input with an accessible name and description', () => {
    const { input, fixture } = setup();
    expect(input.getAttribute('aria-label')).toBe('Select videos');
    expect(input.accept).toBe('video/*');
    expect(input.multiple).toBe(true);
    const hint = fixture.nativeElement.querySelector(`#${input.getAttribute('aria-describedby')}`);
    expect(hint?.textContent).toContain('Up to 5 GB');
  });

  it('emits the chosen files and clears the input so the same file can be chosen again', () => {
    if (typeof DataTransfer === 'undefined') return; // old jsdom
    const { input, host } = setup();
    const file = new File(['x'], 'a.mp4', { type: 'video/mp4' });
    choose(input, [file]);
    expect(host.received).toEqual([[file]]);
    expect(input.value).toBe('');
  });

  it('does not emit if nothing was chosen', () => {
    const { input, host } = setup();
    input.dispatchEvent(new Event('change'));
    expect(host.received).toEqual([]);
  });

  it('can be disabled', () => {
    const { input, fixture, host } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
  });
});
