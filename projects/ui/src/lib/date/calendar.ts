import {
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
} from '@angular/core';
import { I18n } from '../i18n/i18n';
import { TranslatePipe } from '../i18n/pipes';
import { WxButton } from '../button/button';
import {
  addDays,
  addMonths,
  firstDayOfWeek,
  monthGrid,
  normalizeRange,
  parseIsoDate,
  startOfMonth,
  todayIso,
  type WxDateRange,
  type WxIsoDate,
} from './date-utils';
import { ChevronLeft as LucideChevronLeft, ChevronRight as LucideChevronRight } from 'lucide';

let nextId = 0;

/**
 * One-month calendar (WAI-ARIA "date picker dialog" pattern): a grid with one
 * button per day and a single day in the Tab order.
 *
 *   <wx-calendar [(value)]="day" />                          ← one day
 *   <wx-calendar selection="range" [(range)]="period" />     ← a range (two clicks)
 *
 * Keyboard: arrows (day / week), Home/End (week), PageUp/PageDown (month; with
 * Shift, year). Enter/Space picks. Days are ISO text ('2026-10-05').
 */
@Component({
  selector: 'wx-calendar',
  imports: [WxButton, TranslatePipe],
  host: { class: 'block w-full sm:w-72' },
  templateUrl: './calendar.html',
})
export class WxCalendar {
  private readonly i18n = inject(I18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly selection = input<'single' | 'range'>('single');
  readonly value = model<WxIsoDate | null>(null);
  readonly range = model<WxDateRange | null>(null);
  readonly min = input<WxIsoDate | null>(null);
  readonly max = input<WxIsoDate | null>(null);
  /** A day picked (single) or a range completed (range). */
  readonly picked = output<void>();

  protected readonly previousIcon = LucideChevronLeft;
  protected readonly nextIcon = LucideChevronRight;
  protected readonly labelId = `wx-calendar-${nextId++}`;
  protected readonly today = todayIso();

  /** The focused day (the only one with tabindex=0). Returns to the picked one if it changes from outside. */
  protected readonly active = linkedSignal(() => {
    const range = this.range();
    const selected = this.selection() === 'range' ? (range?.from ?? range?.to) : this.value();
    return this.clamp(selected ?? this.today);
  });
  protected readonly month = computed(() => startOfMonth(this.active()));

  private readonly intl = computed(() => this.i18n.intl());
  protected readonly weeks = computed(() => monthGrid(this.month(), firstDayOfWeek(this.intl())));
  protected readonly weekdays = computed(() => {
    const short = new Intl.DateTimeFormat(this.intl(), { weekday: 'narrow' });
    const long = new Intl.DateTimeFormat(this.intl(), { weekday: 'long' });
    return this.weeks()[0].map((day) => {
      const date = parseIsoDate(day)!;
      return { short: short.format(date), long: long.format(date) };
    });
  });
  protected readonly monthLabel = computed(() =>
    new Intl.DateTimeFormat(this.intl(), { month: 'long', year: 'numeric' }).format(
      parseIsoDate(this.month())!,
    ),
  );
  private readonly dayFormat = computed(
    () => new Intl.DateTimeFormat(this.intl(), { dateStyle: 'full' }),
  );

  /** Move focus after rendering only if the keyboard asked for it (not on open or when changing month). */
  private focusPending = false;

  constructor() {
    afterRenderEffect(() => {
      const active = this.active();
      if (!this.focusPending) return;
      this.focusPending = false;
      this.host.querySelector<HTMLElement>(`[data-date="${active}"]`)?.focus();
    });
  }

  protected dayLabel(day: WxIsoDate): string {
    return this.dayFormat().format(parseIsoDate(day)!);
  }

  protected dayNumber(day: WxIsoDate): number {
    return Number(day.slice(8));
  }

  protected isOutside(day: WxIsoDate): boolean {
    return day.slice(0, 7) !== this.month().slice(0, 7);
  }

  protected isDisabled(day: WxIsoDate): boolean {
    const min = this.min();
    const max = this.max();
    return (!!min && day < min) || (!!max && day > max);
  }

  /** Picked endpoint (the day in single; start or end in range). */
  protected isEndpoint(day: WxIsoDate): boolean {
    if (this.selection() === 'single') return this.value() === day;
    const range = this.range();
    return !!range && (range.from === day || range.to === day);
  }

  protected isBetween(day: WxIsoDate): boolean {
    const range = this.range();
    return (
      this.selection() === 'range' &&
      !!range?.from &&
      !!range.to &&
      day > range.from &&
      day < range.to
    );
  }

  /** Day color: picked, from another month or normal; today, bold and underlined. */
  protected dayTone(day: WxIsoDate): string {
    const today = day === this.today ? ' font-semibold underline underline-offset-4' : '';
    if (this.isEndpoint(day))
      return 'bg-primary font-semibold text-primary-fg hover:bg-primary-hover';
    return (this.isOutside(day) ? 'text-fg-muted' : 'text-fg') + ' hover:bg-surface-muted' + today;
  }

  protected pick(day: WxIsoDate): void {
    if (this.isDisabled(day)) return;
    this.active.set(day);
    if (this.selection() === 'single') {
      this.value.set(day);
      this.picked.emit();
      return;
    }
    const range = this.range();
    if (!range?.from || range.to) {
      this.range.set({ from: day, to: null });
    } else {
      this.range.set(normalizeRange({ from: range.from, to: day }));
      this.picked.emit();
    }
  }

  protected moveMonth(delta: number): void {
    this.active.set(this.clamp(addMonths(this.active(), delta)));
  }

  protected moveWithKeyboard(event: KeyboardEvent): void {
    const active = this.active();
    const weekStart = (this.weeks().flat().indexOf(active) % 7) * -1;
    const moves: Record<string, () => WxIsoDate> = {
      ArrowLeft: () => addDays(active, -1),
      ArrowRight: () => addDays(active, 1),
      ArrowUp: () => addDays(active, -7),
      ArrowDown: () => addDays(active, 7),
      Home: () => addDays(active, weekStart),
      End: () => addDays(active, weekStart + 6),
      PageUp: () => addMonths(active, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(active, event.shiftKey ? 12 : 1),
    };
    // Enter/Space pick the ACTIVE day (not the focused button: focus moves after
    // rendering and, when typing fast, it could be one step behind).
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.pick(active);
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.focusPending = true;
    this.active.set(this.clamp(move()));
  }

  private clamp(day: WxIsoDate): WxIsoDate {
    const min = this.min();
    const max = this.max();
    if (min && day < min) return min;
    if (max && day > max) return max;
    return day;
  }
}
