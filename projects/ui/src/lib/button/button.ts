import {
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  isDevMode,
} from '@angular/core';
import { slotVariants } from '../variants/variants';
import { WxIcon, type WxIconInput } from '../icon/icon';

/*
 * slotVariants() turns "options" into Tailwind classes:
 *   buttonStyles({ appearance: 'secondary', size: 's' }).root() → "inline-flex … bg-primary-soft … h-8 px-3"
 * That way the possible combinations are declared in a single place.
 *
 * Note: classes are concatenated, not merged, so two variants must not touch the same
 * property (e.g. two different paddings) or the stylesheet order would decide which wins.
 */
const buttonStyles = slotVariants({
  slots: {
    root: [
      // relative: to place the `loading` spinner on top, centered
      'relative inline-flex shrink-0 cursor-pointer items-center justify-center',
      'whitespace-nowrap rounded-control font-semibold',
      'transition-[background-color,border-color,color,transform] duration-150',
      // Small "press-in" on click, like Taiga: a physical feel without flashy animations
      'active:scale-[0.98]',
      // focus-visible (not focus): the ring only appears when navigating with the keyboard, not on click
      'outline-none focus-visible:ring-4 focus-visible:ring-focus/30',
      'disabled:pointer-events-none disabled:opacity-50',
      // While loading (aria-busy) the cursor shows it; it is not dimmed, as in Taiga
      'aria-busy:cursor-progress',
      // Icon only (the label is empty): the button becomes square
      'has-[.wx-label:empty]:aspect-square has-[.wx-label:empty]:px-0',
    ],
    icon: 'shrink-0',
  },
  variants: {
    appearance: {
      primary: { root: 'bg-primary text-primary-fg hover:bg-primary-hover' },
      // Taiga's "Flat": primary tint, no border. Distinct from the primary without competing with it.
      secondary: { root: 'bg-primary-soft text-primary hover:bg-primary-soft-hover' },
      // With a border, for neutral actions next to a primary (Cancel, Refresh…)
      outline: {
        root: 'border border-border bg-surface-solid text-fg hover:border-border-strong hover:bg-surface-muted',
      },
      ghost: {
        root:
          'text-fg-muted hover:bg-surface-muted hover:text-fg ' +
          'aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary ' +
          'aria-[current=page]:inset-shadow-[0_-2px_var(--ui-primary)] ' +
          'aria-[current=page]:hover:bg-primary-soft-hover',
      },
      danger: { root: 'bg-danger text-danger-fg hover:opacity-90' },
    },
    size: {
      s: { root: 'h-8 gap-1.5 px-3 text-xs', icon: 'size-3.5' },
      m: { root: 'h-10 gap-2 px-4 text-sm', icon: 'size-4' },
      l: { root: 'h-12 gap-2 px-6 text-[0.9375rem]', icon: 'size-[1.125rem]' },
    },
  },
  defaultVariants: { appearance: 'primary', size: 'm' },
});

/**
 * The selector is an ATTRIBUTE on the native <button>/<a>, not its own tag.
 * Why? If it were <wx-button> with a <button> inside:
 *  - type, disabled, aria-*, routerLink, (click)… would have to be forwarded by hand;
 *  - the element receiving the consumer's classes/events would not be the real button.
 * With the attribute the consumer keeps using plain HTML:
 *
 *   <button wxButton appearance="secondary" (click)="cancel()">Cancel</button>
 *   <a wxButton routerLink="/new" iconStart="plus">New</a>
 *   <button wxButton iconStart="trash-2" aria-label="Delete"></button>   ← icon only: square
 *   <button wxButton [loading]="save.isPending()" (click)="save.mutate()">Save</button>
 *
 * Icons: by name ("plus", "trash-2"…, the ones from lucide.dev) registered with
 * provideWxIcons, or passing the icon directly: [iconStart]="LucidePlus".
 */
@Component({
  selector: 'button[wxButton], a[wxButton]',
  imports: [WxIcon],
  // OnPush: it only re-renders when an input/signal changes. Faster and more predictable.
  host: {
    // host: the classes go on the <button> itself, not on a wrapper
    '[class]': 'styles().root()',
    // Loading = "busy and unavailable" for the screen reader, WITHOUT using `disabled`
    // (see the constructor for why).
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'loading() || null',
  },
  template: `
    @if (loading()) {
      <span aria-hidden="true" class="absolute inset-0 grid place-items-center">
        <span
          class="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
        ></span>
      </span>
    }
    <!--
      Content. While loading it is hidden with opacity-0 and NOT with "invisible" (visibility:hidden):
       - it still takes up its space → the button does not change width;
       - it stays in the accessibility tree → the button keeps its name ("Save").
      gap-[inherit]: uses the same spacing between icon and text as the button.
    -->
    <span
      class="inline-flex items-center gap-[inherit] transition-opacity"
      [class.opacity-0]="loading()"
    >
      @if (iconStart(); as icon) {
        <svg [wxIcon]="icon" aria-hidden="true" [class]="styles().icon()"></svg>
      }
      <!-- empty .wx-label = icon-only button (see has-[.wx-label:empty] above) -->
      <span class="wx-label empty:hidden"><ng-content /></span>
      @if (iconEnd(); as icon) {
        <svg [wxIcon]="icon" aria-hidden="true" [class]="styles().icon()"></svg>
      }
    </span>
  `,
})
export class WxButton {
  private readonly host =
    inject<ElementRef<HTMLButtonElement | HTMLAnchorElement>>(ElementRef).nativeElement;

  // input() creates a "signal input": it is read as a function, this.appearance()
  readonly appearance = input<'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'>('primary');
  readonly size = input<'s' | 'm' | 'l'>('m');
  /** Name of a registered icon ("plus") or the icon itself (LucidePlus). */
  readonly iconStart = input<WxIconInput | null>(null);
  readonly iconEnd = input<WxIconInput | null>(null);
  /** Shows a spinner and blocks the button. Ideal for [loading]="mutation.isPending()". */
  readonly loading = input(false, { transform: booleanAttribute });

  // computed() is only recalculated when one of the signals it reads changes
  protected readonly styles = computed(() =>
    buttonStyles({ appearance: this.appearance(), size: this.size() }),
  );

  constructor() {
    /*
     * Block clicks while loading, WITHOUT the `disabled` attribute. Why not disabled?
     *  - When a focused button is disabled, the browser removes its focus: whoever pressed it
     *    with the keyboard is left "lost" on <body>.
     *  - <a> does not support disabled.
     *
     * We listen to the click in the CAPTURE phase on the button itself: on the target element,
     * capture listeners run before the normal ones, so we get there before
     * the consumer's (click) and routerLink. stopImmediatePropagation prevents them from
     * running: the request is not sent twice. Enter and Space on a button
     * also generate a "click", so the keyboard is blocked as well.
     */
    this.host.addEventListener(
      'click',
      (event) => {
        if (!this.loading()) return;
        event.preventDefault(); // on <a>, prevents navigation
        event.stopImmediatePropagation();
      },
      { capture: true },
    );

    // Development-only warning: a button without text or aria-label is just "button" to a screen reader.
    if (isDevMode()) {
      afterNextRender(() => {
        const hasName =
          this.host.textContent?.trim() ||
          this.host.getAttribute('aria-label') ||
          this.host.getAttribute('aria-labelledby');
        if (!hasName) console.warn('[wxButton] Button without text: add aria-label.', this.host);
      });
    }
  }
}
