import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { WX_TABS } from './tabs';

const meta: Meta = {
  title: 'UI/Tabs',
  decorators: [moduleMetadata({ imports: [WX_TABS] })],
  tags: ['autodocs'],
};
export default meta;

/** Try the keyboard: click a tab and move with ← →, Home and End. */
export const Default: StoryObj = {
  render: () => ({
    template: `
      <div ngTabs>
        <div ngTabList wxTabList selectedTab="recent">
          <button ngTab wxTab value="recent">Recent</button>
          <button ngTab wxTab value="results">Latest result</button>
          <button ngTab wxTab value="settings">Settings</button>
        </div>
        <div ngTabPanel wxTabPanel value="recent"><ng-template ngTabContent><p class="m-0 text-sm">Recent analyses…</p></ng-template></div>
        <div ngTabPanel wxTabPanel value="results"><ng-template ngTabContent><p class="m-0 text-sm">Latest result…</p></ng-template></div>
        <div ngTabPanel wxTabPanel value="settings"><ng-template ngTabContent><p class="m-0 text-sm">Settings…</p></ng-template></div>
      </div>
    `,
  }),
};
