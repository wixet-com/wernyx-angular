import { Component, booleanAttribute, input, output, signal } from '@angular/core';
import { TranslatePipe } from '../i18n/pipes';
import { CloudUpload as LucideCloudUpload } from 'lucide';
import { WxIcon } from '../icon/icon';

let nextId = 0;

/**
 * Area to drop files or click and choose them (Taiga's `tui-input-files`).
 *
 *   <wx-input-files label="Select videos" accept="video/*" multiple
 *                   hint="MP4, MOV or WebM · up to 5 GB"
 *                   (filesChange)="add($event)">
 *     Drag videos here or <span class="font-semibold text-primary">browse</span>
 *   </wx-input-files>
 *
 * How it works: an invisible NATIVE <input type="file"> covers the whole area.
 *  - Click anywhere → opens the system picker.
 *  - Drop files on it → the browser assigns them to the input (on its own).
 *  - Keyboard and screen reader → it is a native control: Tab, Enter/Space
 *    and "Select videos, file upload button" without custom code.
 * We only render the area and the "dragging over" state.
 *
 * The component does NOT validate: it emits what the user chose and the consumer decides
 * (type, size…) and shows the error on each file. `accept` only filters the
 * system dialog; a dropped file may not match it.
 */
@Component({
  selector: 'wx-input-files',
  imports: [WxIcon, TranslatePipe],
  host: { class: 'block' },
  template: `
    <label
      class="relative flex flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed px-6 py-8 text-center transition-colors duration-150 has-[:focus-visible]:border-primary has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-primary/15 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
      [class]="
        dragging()
          ? 'border-primary bg-primary-soft'
          : 'border-border-strong bg-surface-muted/50 hover:border-primary/60 hover:bg-primary-soft/50'
      "
      (dragenter)="dragging.set(true)"
      (dragleave)="dragging.set(false)"
      (drop)="dragging.set(false)"
    >
      <input
        type="file"
        class="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        [attr.aria-label]="label()"
        [attr.aria-describedby]="hint() ? hintId : null"
        [accept]="accept()"
        [multiple]="multiple()"
        [disabled]="disabled()"
        (change)="emitChosenFiles($event)"
      />

      <span
        aria-hidden="true"
        class="grid size-11 place-items-center rounded-full bg-surface text-primary shadow-card transition-transform duration-150"
        [class.-translate-y-0.5]="dragging()"
      >
        <svg [wxIcon]="icon" class="size-5"></svg>
      </span>
      <span aria-hidden="true" class="text-sm text-fg">
        <ng-content>
          {{ 'ui.dropFiles' | t }}
          <span class="font-semibold text-primary">{{ 'ui.browse' | t }}</span>
        </ng-content>
      </span>
      @if (hint()) {
        <span [id]="hintId" class="text-xs text-fg-muted">{{ hint() }}</span>
      }
    </label>
  `,
})
export class WxInputFiles {
  /** Accessible name of the input (the visible text is decorative and may vary). */
  readonly label = input.required<string>();
  /** Formats, maximum size… Linked to the input with aria-describedby. */
  readonly hint = input<string>();
  readonly accept = input('');
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The files chosen or dropped in each interaction (never empty). */
  readonly filesChange = output<File[]>();

  protected readonly dragging = signal(false);
  protected readonly icon = LucideCloudUpload;
  protected readonly hintId = `wx-input-files-hint-${nextId++}`;

  protected emitChosenFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    // Clear the input: otherwise choosing the same file again would not fire (change).
    input.value = '';
    if (files.length) this.filesChange.emit(files);
  }
}
