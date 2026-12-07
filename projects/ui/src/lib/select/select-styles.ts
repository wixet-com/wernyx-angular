import { ConnectedPosition } from '@angular/cdk/overlay';
import { variants } from '../variants/variants';

/** The field "box": same look as wxInput so the whole form matches. */
export const fieldBoxStyles = variants({
  base:
    'relative flex w-full items-center gap-2 rounded-control border bg-surface-solid px-3 text-sm text-fg ' +
    'transition-[border-color,box-shadow] duration-150',
  variants: {
    size: {
      s: 'h-8',
      m: 'h-10',
    },
    invalid: {
      true: 'border-danger',
      false: 'border-border hover:border-border-strong',
    },
    // Focus: the same halo as the inputs. focus-within because focus is on a child.
    focusable: {
      true: 'focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15',
    },
    disabled: {
      true: 'pointer-events-none opacity-50',
    },
  },
  defaultVariants: { size: 'm', invalid: false, focusable: true },
});

/**
 * The floating panel that contains the list. w-full: the CDK container
 * (.cdk-overlay-pane) already has the field's width, but it is display:flex and without
 * this the panel would shrink to the size of its content.
 */
export const PANEL_CLASSES =
  'w-full overflow-hidden rounded-control border border-border bg-surface-solid p-1 shadow-popup';

/**
 * The scrolling list: max-h-72 (≈ 8 options). This way 20 items do not make a
 * giant dropdown, and overscroll-contain prevents the page from scrolling when
 * reaching the end of the list.
 */
export const LISTBOX_CLASSES = 'max-h-72 overflow-y-auto overscroll-contain outline-none';

/**
 * Each option. Two highlights:
 *  - hover (mouse over): soft background. Visual feedback only; it does not change what Enter picks.
 *    not-aria-disabled: disabled options do not react to the mouse.
 *    not-data-[active=true]: on the active option its own style wins (without this,
 *    the hover selector is more specific and would remove the active option's style).
 *  - data-active="true" (set by Aria when navigating with the keyboard): the same background PLUS an
 *    outline. The outline shows focus with enough contrast (WCAG 2.4.7 / 1.4.11)
 *    and tells "what Enter will pick" apart from "where the mouse is".
 *    Note: do not use a darker background for the active one; the secondary gray text (email,
 *    etc.) would no longer reach the minimum 4.5:1 contrast (axe detects it in a11y.spec.ts).
 * Other Aria attributes:
 *  - aria-selected="true": the chosen option (shows the ✓).
 *  - aria-disabled="true": it cannot be chosen.
 */
export const OPTION_CLASSES =
  'group flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-fg transition-colors duration-100 ' +
  'hover:not-aria-disabled:not-data-[active=true]:bg-surface-muted ' +
  'data-[active=true]:bg-surface-muted data-[active=true]:outline-2 data-[active=true]:-outline-offset-2 data-[active=true]:outline-focus ' +
  'aria-selected:font-medium ' +
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

/** Messages inside the panel: loading, no results, error… */
export const STATUS_CLASSES = 'm-0 px-3 py-2 text-sm text-fg-muted';
export const STATUS_ERROR_CLASSES = 'm-0 px-3 py-2 text-sm text-danger';

/**
 * Where the panel is placed (CDK Overlay): below the field and, if it does not fit,
 * above. The CDK tries the positions in order and picks the first one that fits.
 */
export const PANEL_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 6 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -6 },
];
