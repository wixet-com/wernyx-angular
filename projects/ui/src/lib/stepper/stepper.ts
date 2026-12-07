import { NgTemplateOutlet } from '@angular/common';
import { Component, booleanAttribute, computed, inject, input, model } from '@angular/core';
import { Check as LucideCheck } from 'lucide';
import { I18n } from '../i18n/i18n';
import { WxIcon } from '../icon/icon';

export interface WxStep {
  readonly label: string;
  /** One line below the name (only on wide screens). */
  readonly description?: string;
}

/**
 * Step indicator for a long process (sign-up, import wizard).
 * It only shows where you are; the page provides each step's content:
 *
 *   <wx-stepper [steps]="steps" [(current)]="step" [label]="'imports.progress' | t" />
 *   @switch (step()) {
 *     @case (0) { <app-import-source … (next)="step.set(1)" /> }
 *     @case (1) { … }
 *   }
 *
 * - Completed steps are buttons to go back to them (with `free`, all of them).
 *   Moving forward is decided by the page after validating the current step.
 * - Accessible: ordered list inside a <nav>, aria-current="step" on the
 *   current one and "completed" read on the previous ones.
 * - On phones it is summarized as "Step 2 of 4 · Name" + progress bar.
 */
@Component({
  selector: 'wx-stepper',
  imports: [NgTemplateOutlet, WxIcon],
  host: { class: 'block' },
  template: `
    <nav [attr.aria-label]="label() ?? i18n.t('ui.stepper.label')">
      <!-- Phone: compact summary -->
      <div class="grid gap-2 sm:hidden">
        <p class="m-0 text-sm">
          <span class="text-fg-muted">{{ progressText() }} · </span>
          <span class="font-semibold text-heading" aria-current="step">{{
            currentStep()?.label
          }}</span>
        </p>
        <div class="h-1.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
          <div
            class="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none"
            [style.width.%]="percent()"
          ></div>
        </div>
      </div>

      <!-- Wide screens: all the steps -->
      <ol class="m-0 hidden list-none gap-2 p-0 sm:flex">
        @for (step of steps(); track $index; let i = $index; let last = $last) {
          <li
            class="flex min-w-0 flex-1 items-start gap-2"
            [attr.aria-current]="i === current() ? 'step' : null"
          >
            @if (canGoTo(i)) {
              <button
                type="button"
                class="group flex min-w-0 cursor-pointer items-start gap-3 rounded-control p-1 text-left outline-none focus-visible:ring-3 focus-visible:ring-focus/30"
                (click)="current.set(i)"
              >
                <ng-container *ngTemplateOutlet="marker; context: { $implicit: step, i }" />
              </button>
            } @else {
              <div class="flex min-w-0 items-start gap-3 p-1">
                <ng-container *ngTemplateOutlet="marker; context: { $implicit: step, i }" />
              </div>
            }
            @if (!last) {
              <span
                aria-hidden="true"
                class="mt-4.5 h-px min-w-4 flex-1"
                [class]="i < current() ? 'bg-primary' : 'bg-border-strong'"
              ></span>
            }
          </li>
        }
      </ol>
    </nav>

    <ng-template #marker let-step let-i="i">
      <span
        aria-hidden="true"
        class="grid size-8 shrink-0 place-items-center rounded-full border text-xs font-bold tabular-nums"
        [class]="markerClasses(i)"
      >
        @if (i < current()) {
          <svg [wxIcon]="check" class="size-4"></svg>
        } @else {
          {{ i + 1 }}
        }
      </span>
      <span class="grid min-w-0 gap-0.5 pt-1.5">
        <span
          class="truncate text-sm font-semibold"
          [class]="i === current() ? 'text-heading' : 'text-fg-muted group-hover:text-fg'"
        >
          {{ step.label }}
          @if (i < current()) {
            <span class="sr-only">({{ i18n.t('ui.stepper.completed') }})</span>
          }
        </span>
        @if (step.description) {
          <span class="truncate text-xs text-fg-muted">{{ step.description }}</span>
        }
      </span>
    </ng-template>
  `,
})
export class WxStepper {
  readonly steps = input.required<readonly WxStep[]>();
  /** Index of the current step (from 0). */
  readonly current = model(0);
  /** Name of the <nav> ("Import progress"). By default, "Progress". */
  readonly label = input<string>();
  /** Any step can be jumped to, not only completed ones. */
  readonly free = input(false, { transform: booleanAttribute });

  protected readonly i18n = inject(I18n);
  protected readonly check = LucideCheck;

  protected readonly currentStep = computed(() => this.steps().at(this.current()));
  protected readonly progressText = computed(() =>
    this.i18n.t('ui.stepper.progress', {
      current: this.current() + 1,
      total: this.steps().length,
    }),
  );
  protected readonly percent = computed(
    () => ((this.current() + 1) / Math.max(1, this.steps().length)) * 100,
  );

  protected canGoTo(index: number): boolean {
    return index !== this.current() && (this.free() || index < this.current());
  }

  protected markerClasses(index: number): string {
    const current = this.current();
    if (index < current) return 'border-primary bg-primary text-primary-fg';
    if (index === current) return 'border-primary bg-primary-soft text-primary';
    return 'border-border-strong text-fg-muted';
  }
}
