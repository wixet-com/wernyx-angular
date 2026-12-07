import { Directive } from '@angular/core';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@angular/aria/menu';

/*
 * DROPDOWN MENU = Angular Aria (behaviour) + these directives (look).
 *
 * Aria handles:
 *  - role="menu"/"menuitem", aria-haspopup and aria-expanded on the button
 *  - opening with click/Enter/arrow down and focusing the first item
 *  - arrows up/down, typeahead by initial letter, Escape to close
 *  - returning focus to the button on close
 * and exposes the state in attributes that we style with Tailwind:
 *  - data-visible="true|false" on the menu  → we hide it if false
 *  - data-active="true" on the item highlighted by keyboard or mouse
 *
 * We position with CSS (absolute) inside a `relative` container: it is the
 * simplest and enough for a menu in the header. If one day you need it to
 * reposition itself on reaching the screen edge, that is what
 * the @angular/cdk Overlay provides (cdkConnectedOverlay).
 *
 *   <div class="relative">
 *     <button ngMenuTrigger [menu]="userMenu">…</button>
 *     <div ngMenu wxMenu #userMenu="ngMenu" (itemSelected)="onSelect($event)">
 *       <ng-template ngMenuContent>
 *         <div ngMenuItem wxMenuItem value="profile">Profile</div>
 *       </ng-template>
 *     </div>
 *   </div>
 */

@Directive({
  selector: '[wxMenu]',
  host: {
    class:
      'absolute right-0 top-full z-50 mt-2 min-w-52 rounded-control border border-border bg-surface-solid p-1 shadow-popup ' +
      'outline-none data-[visible=false]:hidden',
  },
})
export class WxMenu {}

@Directive({
  selector: '[wxMenuItem]',
  host: {
    class:
      'flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-fg outline-none ' +
      'data-[active=true]:bg-surface-muted ' +
      'aria-disabled:pointer-events-none aria-disabled:opacity-50',
  },
})
export class WxMenuItem {}

export const WX_MENU = [Menu, MenuContent, MenuItem, MenuTrigger, WxMenu, WxMenuItem] as const;
