import { Dialog } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { firstValueFrom } from 'rxjs';
import { ExampleFormDialog, type InviteMember } from '../playground/example-form-dialog';
import { WxButton } from '../button/button';
import { WxToaster } from '../toast/toaster';
import { WxToasterOutlet } from '../toast/toaster-outlet';
import { WxDialogs } from './dialogs';

/**
 * The common dialogs (WxDialogs) and an example of a modal with a form.
 * What each one returns is shown in "Result" (and read by the component tests).
 */
@Component({
  selector: 'story-dialogs',
  imports: [WxButton, WxToasterOutlet],
  template: `
    <div class="flex flex-wrap gap-2">
      <button wxButton appearance="outline" (click)="confirm()">Confirm</button>
      <button wxButton appearance="danger" iconStart="trash-2" (click)="remove()">Delete</button>
      <button wxButton appearance="danger" (click)="removeTyping()">Delete (type the name)</button>
      <button wxButton appearance="outline" (click)="removeFailing()">Delete (fails once)</button>
      <button wxButton iconStart="plus" (click)="create()">Create by name</button>
      <button wxButton appearance="secondary" (click)="invite()">Form dialog</button>
    </div>
    <p role="status" class="mt-4 font-mono text-xs text-fg-muted">Result: {{ result() }}</p>
    <wx-toaster />
  `,
})
class DialogsDemo {
  private readonly dialogs = inject(WxDialogs);
  private readonly dialog = inject(Dialog);
  private readonly toaster = inject(WxToaster);
  protected readonly result = signal('—');
  private failures = 0;

  protected async confirm(): Promise<void> {
    const ok = await this.dialogs.confirm({
      heading: 'Publish the report?',
      message: 'Everyone in the project will be able to see it.',
      confirmLabel: 'Publish',
    });
    this.result.set(String(ok));
  }

  protected async remove(): Promise<void> {
    const ok = await this.dialogs.confirmDelete({
      name: 'Interviews',
      action: () => wait(600),
    });
    this.result.set(String(ok));
    if (ok) this.toaster.success('“Interviews” deleted.');
  }

  protected async removeTyping(): Promise<void> {
    const ok = await this.dialogs.confirmDelete({ name: 'production', requireTyping: true });
    this.result.set(String(ok));
  }

  protected async removeFailing(): Promise<void> {
    const ok = await this.dialogs.confirmDelete({
      name: 'Interviews',
      action: async () => {
        await wait(400);
        if (this.failures++ === 0) throw new Error('server error');
      },
    });
    this.result.set(String(ok));
  }

  protected async create(): Promise<void> {
    const name = await this.dialogs.promptName({
      heading: 'Create collection',
      placeholder: 'Interviews October',
      validate: (value) => (value.toLowerCase() === 'test' ? '“test” is reserved.' : null),
      action: () => wait(500),
    });
    this.result.set(name === null ? 'null' : name);
    if (name) this.toaster.success(`“${name}” created.`);
  }

  protected async invite(): Promise<void> {
    const ref = this.dialog.open<InviteMember>(ExampleFormDialog, { ariaLabel: 'Invite member' });
    const invited = await firstValueFrom(ref.closed);
    this.result.set(invited ? JSON.stringify(invited) : 'undefined');
    if (invited) this.toaster.success(`Invite sent to ${invited.email}.`);
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const meta: Meta<DialogsDemo> = {
  title: 'UI/Dialogs',
  component: DialogsDemo,
  parameters: { docs: { story: { height: '520px' } } },
  // Dialogs render outside the story (overlay): manual axe, like the playground.
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<DialogsDemo> = {};
