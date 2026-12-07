import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { Component, Directive, ElementRef, DestroyRef, inject, input, signal } from '@angular/core';

let nextId = 0;

/** The bubble. role="tooltip" and its id are linked with aria-describedby. */
@Component({
  selector: 'wx-tooltip-bubble',
  host: {
    role: 'tooltip',
    '[id]': 'id()',
    class:
      'block max-w-64 rounded-lg bg-heading px-2.5 py-1.5 text-xs font-medium text-background shadow-popup',
  },
  template: `{{ text() }}`,
})
export class WxTooltipBubble {
  readonly id = signal('');
  readonly text = signal('');
}

/**
 * Tooltip: help text on mouse hover or keyboard focus.
 *
 *   <button wxButton iconStart="trash-2" aria-label="Delete" wxTooltip="Delete"></button>
 *
 * - It appears after 400 ms (it does not flicker when the mouse crosses the page) and goes away
 *   on leaving, on losing focus or with Escape (WCAG 1.4.13).
 * - It is a DESCRIPTION (aria-describedby), not the name: an icon-only button
 *   still needs its aria-label.
 * - Do not put anything essential in a tooltip: touch screens have no hover.
 */
@Directive({
  selector: '[wxTooltip]',
  host: {
    '(mouseenter)': 'scheduleShow()',
    '(focusin)': 'scheduleShow()',
    '(mouseleave)': 'hide()',
    '(focusout)': 'hide()',
    '(keydown.escape)': 'hide()',
    '[attr.aria-describedby]': 'open() ? id : null',
  },
})
export class WxTooltip {
  readonly text = input.required<string>({ alias: 'wxTooltip' });

  private readonly overlay = inject(Overlay);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly id = `wx-tooltip-${nextId++}`;
  private overlayRef: OverlayRef | null = null;
  protected readonly open = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.hide());
  }

  protected scheduleShow(): void {
    clearTimeout(this.timer);
    if (this.overlayRef || !this.text()) return;
    this.timer = setTimeout(() => this.show(), 400);
  }

  protected hide(): void {
    clearTimeout(this.timer);
    this.overlayRef?.dispose();
    this.overlayRef = null;
    this.open.set(false);
  }

  private show(): void {
    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(this.host)
      .withPositions([
        { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -6 },
        { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 6 },
      ]);
    this.overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.close(),
    });
    const bubble = this.overlayRef.attach(new ComponentPortal(WxTooltipBubble)).instance;
    bubble.id.set(this.id);
    bubble.text.set(this.text());
    this.open.set(true);
  }
}
