import { Component, Directive, computed, inject, input } from '@angular/core';
import { slotVariants } from '../variants/variants';
import { WxProgress } from '../progress/progress';
import { I18n } from '../i18n/i18n';
import { formatFileSize } from './file-size';
import {
  CircleAlert as LucideCircleAlert,
  CircleCheck as LucideCircleCheck,
  File as LucideFile,
  LoaderCircle as LucideLoaderCircle,
  TriangleAlert as LucideTriangleAlert,
} from 'lucide';
import { WxIcon } from '../icon/icon';

export type WxFileTone = 'neutral' | 'loading' | 'success' | 'warning' | 'danger';

const ICONS = {
  neutral: LucideFile,
  loading: LucideLoaderCircle,
  success: LucideCircleCheck,
  warning: LucideTriangleAlert,
  danger: LucideCircleAlert,
} as const;

const fileStyles = slotVariants({
  slots: {
    iconBox: 'grid size-10 shrink-0 place-items-center rounded-control',
    icon: 'size-[1.125rem]',
    status: 'font-semibold',
  },
  variants: {
    tone: {
      neutral: { iconBox: 'bg-surface-muted text-fg-muted', status: 'text-fg-muted' },
      loading: {
        iconBox: 'bg-primary-soft text-primary',
        icon: 'animate-spin',
        status: 'text-primary',
      },
      success: { iconBox: 'bg-success-soft text-success', status: 'text-success' },
      warning: { iconBox: 'bg-warning-soft text-warning', status: 'text-warning' },
      danger: { iconBox: 'bg-danger-soft text-danger', status: 'text-danger' },
    },
  },
  defaultVariants: { tone: 'neutral' },
});

/**
 * A file in a list (Taiga's `tui-file`): icon by status,
 * name, size, status and, optionally, progress and actions.
 *
 *   <ul wxFileList>
 *     <li wx-file [file]="f" status="Uploading" tone="loading" [progress]="40">
 *       <button wxFileAction …>…</button>        ← actions, on the right
 *       <p>Any extra detail</p>                   ← below the name
 *     </li>
 *   </ul>
 *
 * Pure presentation: it knows nothing about queues or uploads. `status` is the
 * text (required: color/icon alone does not inform everyone) and
 * `tone` only its look.
 */
@Component({
  selector: 'wx-file, li[wx-file]',
  imports: [WxIcon, WxProgress],
  host: { class: 'flex items-start gap-3 py-3 first:pt-0 last:pb-0' },
  template: `
    <span aria-hidden="true" [class]="styles().iconBox()">
      <svg [wxIcon]="icon()" [class]="styles().icon()"></svg>
    </span>

    <div class="min-w-0 flex-1">
      <p class="m-0 truncate text-sm font-semibold text-heading" [title]="file().name">
        {{ file().name }}
      </p>
      <p class="m-0 mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-fg-muted">
        <span>{{ size() }}</span>
        <span aria-hidden="true">·</span>
        <span [class]="styles().status()">{{ status() }}</span>
        @if (progress() !== null) {
          <span class="tabular-nums">{{ progress() }}%</span>
        }
      </p>
      @if (progress() !== null) {
        <progress
          wxProgress
          class="mt-2"
          [value]="progress()"
          max="100"
          [attr.aria-label]="progressLabel() || i18n.t('ui.progressOf', { name: file().name })"
        ></progress>
      }
      <div class="text-sm empty:hidden [&>*]:mt-2"><ng-content /></div>
    </div>

    <div class="flex shrink-0 items-center gap-1 empty:hidden">
      <ng-content select="[wxFileAction]" />
    </div>
  `,
})
export class WxFile {
  protected readonly i18n = inject(I18n);

  /** Something with a name and size: a File, or its data if it comes from the server. */
  readonly file = input.required<Pick<File, 'name' | 'size'>>();
  readonly status = input.required<string>();
  readonly tone = input<WxFileTone>('neutral');
  /** 0–100. null = no bar. */
  readonly progress = input<number | null>(null);
  /** Accessible name of the bar; by default "Progress of <file>" in the active language. */
  readonly progressLabel = input<string>();

  protected readonly styles = computed(() => fileStyles({ tone: this.tone() }));
  protected readonly icon = computed(() => ICONS[this.tone()]);
  protected readonly size = computed(() => formatFileSize(this.file().size, this.i18n.intl()));
}

/** The list that groups several wx-file items, separated by a line. */
@Directive({
  selector: '[wxFileList]',
  host: { class: 'm-0 grid list-none divide-y divide-border p-0' },
})
export class WxFileList {}

/**
 * A file's action button: small, icon only. It needs aria-label
 * (what it does) and `title` is advisable so mouse users see it too.
 *
 *   <button wxFileAction aria-label="Remove" title="Remove"><svg wxIcon="x" …></svg></button>
 */
@Directive({
  selector: 'button[wxFileAction]',
  host: {
    type: 'button',
    class:
      'grid size-8 cursor-pointer place-items-center rounded-lg text-fg-muted outline-none transition-colors ' +
      'hover:bg-surface-muted hover:text-fg focus-visible:ring-3 focus-visible:ring-focus/30 ' +
      'disabled:pointer-events-none disabled:opacity-50',
  },
})
export class WxFileAction {}

export const WX_FILES = [WxFile, WxFileList, WxFileAction] as const;
