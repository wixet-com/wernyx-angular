import { Directive } from '@angular/core';
import { Tab, TabContent, TabList, TabPanel, Tabs } from '@angular/aria/tabs';

/*
 * TABS = Angular Aria (behaviour) + these directives (look).
 *
 * @angular/aria is "headless": it brings no styles, it just does the hard part well:
 *  - tablist / tab / tabpanel roles and the correct aria-selected / aria-controls
 *  - keyboard: arrows to move, Home/End, a single tab in the Tab order (roving tabindex)
 *  - `inert` on the hidden panels
 * We only add classes. And since Aria already writes aria-selected="true" on
 * the active tab, we style it with Tailwind's `aria-selected:` variant;
 * no state of our own is needed.
 *
 *   <div ngTabs>
 *     <div ngTabList wxTabList selectedTab="overview">
 *       <button ngTab wxTab value="overview">Overview</button>
 *       <button ngTab wxTab value="results">Results</button>
 *     </div>
 *     <div ngTabPanel wxTabPanel value="overview">
 *       <ng-template ngTabContent>…</ng-template>   ← created only when the tab opens
 *     </div>
 *   </div>
 */

@Directive({
  selector: '[wxTabList]',
  host: {
    class: 'inline-flex gap-1 rounded-control bg-surface-muted p-1',
  },
})
export class WxTabList {}

@Directive({
  selector: '[wxTab]',
  host: {
    class:
      'cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-semibold text-fg-muted ' +
      'outline-none transition-colors hover:text-fg ' +
      'focus-visible:ring-4 focus-visible:ring-focus/30 ' +
      'aria-selected:bg-surface-solid aria-selected:text-heading aria-selected:shadow-card',
  },
})
export class WxTab {}

@Directive({
  selector: '[wxTabPanel]',
  // Aria marks inactive panels with `inert`; we hide them with it.
  host: { class: 'block pt-6 outline-none [&[inert]]:hidden' },
})
export class WxTabPanel {}

/** Everything needed for tabs in a single import. */
export const WX_TABS = [
  Tabs,
  TabList,
  Tab,
  TabPanel,
  TabContent,
  WxTabList,
  WxTab,
  WxTabPanel,
] as const;
