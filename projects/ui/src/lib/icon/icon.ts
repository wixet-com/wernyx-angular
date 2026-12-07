import {
  Component,
  ElementRef,
  InjectionToken,
  Renderer2,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  type Provider,
} from '@angular/core';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  X,
  type IconNode,
} from 'lucide';

/**
 * An icon as DATA: the list of SVG elements that draw it. It is the format of
 * the icons in the `lucide` package (import { Funnel } from 'lucide').
 */
export type WxIconNode = IconNode;

/** An icon (data) or the name of one registered with provideWxIcons ("plus", "trash-2"…). */
export type WxIconInput = WxIconNode | string;

/**
 * The icons the library's own components use by name: they are always
 * registered. If a component uses a new one, add it here (icons.spec.ts checks it).
 */
export const WX_LIBRARY_ICONS: Readonly<Record<string, WxIconNode>> = {
  'arrow-left': ArrowLeft,
  calendar: Calendar,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  'refresh-cw': RefreshCw,
  x: X,
};

/** Icons usable by name: the library's plus those the app registers. */
export const WX_ICONS = new InjectionToken<Readonly<Record<string, WxIconNode>>>('WX_ICONS', {
  factory: () => WX_LIBRARY_ICONS,
});

/**
 * Registers the icons the app uses by name, in addition to the library's.
 * The name is the lucide.dev one in kebab-case: Trash2 → "trash-2".
 *
 *   providers: [provideWxIcons({ plus: Plus, 'trash-2': Trash2 })]
 */
export function provideWxIcons(icons: Readonly<Record<string, WxIconNode>>): Provider {
  return { provide: WX_ICONS, useValue: { ...WX_LIBRARY_ICONS, ...icons } };
}

/**
 * SVG icon (24×24 strokes that follow the text color: `currentColor`).
 *
 *   <svg wxIcon="x" class="size-4" aria-hidden="true"></svg>      ← by registered name
 *   <svg [wxIcon]="icon()" class="size-5" aria-hidden="true"></svg> ← data (import { X } from 'lucide')
 *
 * Why not the @lucide/angular components? Each icon was a component with its
 * own compiled template (~4 kB per icon). Here each icon is its data (~200 bytes)
 * and a single component draws them.
 *
 * Almost always decorative: give it aria-hidden="true" and name the button that holds it.
 */
@Component({
  selector: 'svg[wxIcon]',
  host: {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  },
  template: '',
})
export class WxIcon {
  readonly icon = input.required<WxIconInput>({ alias: 'wxIcon' });

  private readonly registry = inject(WX_ICONS);
  private readonly host = inject<ElementRef<SVGSVGElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);

  private readonly nodes = computed<WxIconNode>(() => {
    const icon = this.icon();
    if (typeof icon !== 'string') return icon;
    const found = this.registry[icon];
    if (!found && isDevMode()) {
      console.warn(`[wxIcon] The icon "${icon}" is not registered (provideWxIcons).`);
    }
    return found ?? [];
  });

  constructor() {
    // Drawing = replacing the children of the <svg> with the icon's elements.
    effect(() => {
      const nodes = this.nodes();
      for (const child of Array.from(this.host.childNodes)) {
        this.renderer.removeChild(this.host, child);
      }
      for (const [tag, attrs] of nodes) {
        const element = this.renderer.createElement(tag, 'svg');
        for (const [name, value] of Object.entries(attrs)) {
          if (name !== 'key' && value !== undefined) {
            this.renderer.setAttribute(element, name, String(value));
          }
        }
        this.renderer.appendChild(this.host, element);
      }
    });
  }
}
