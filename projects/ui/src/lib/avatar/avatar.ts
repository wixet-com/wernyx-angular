import { Component, computed, input, signal } from '@angular/core';

const SIZES = { xs: 'size-6 text-[0.625rem]', s: 'size-8 text-xs', m: 'size-10 text-sm' } as const;

/**
 * Round avatar: a photo if there is a `src` (and it loads); otherwise, the initials.
 *
 *   <wx-avatar name="Jane Smith" src="jane.jpg" size="s" />
 *
 * Accessibility: it is decorative (aria-hidden) because it almost always sits next
 * to the written name; otherwise the screen reader would read "Jane Smith" twice.
 */
@Component({
  selector: 'wx-avatar',
  host: {
    'aria-hidden': 'true',
    class:
      'inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-soft font-semibold text-primary',
    '[class]': 'sizeClass()',
  },
  template: `
    @if (src() && !failed()) {
      <!-- alt="": decorative, see above. (error): if the URL fails, fall back to the initials -->
      <img [src]="src()" alt="" class="size-full object-cover" (error)="failed.set(true)" />
    } @else {
      {{ initials() }}
    }
  `,
})
export class WxAvatar {
  readonly name = input.required<string>();
  readonly src = input<string | null>();
  readonly size = input<keyof typeof SIZES>('m');

  protected readonly failed = signal(false);
  protected readonly sizeClass = computed(() => SIZES[this.size()]);
  protected readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]!.toUpperCase())
      .join(''),
  );
}
