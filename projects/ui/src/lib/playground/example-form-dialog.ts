import { DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { FormField, email, form, required } from '@angular/forms/signals';
import { WxButton } from '../button/button';
import { WxDialog, WxDialogActions } from '../dialog/dialog';
import { WxField } from '../forms/field';
import { WxInput } from '../forms/input';
import { WxNativeSelect } from '../forms/native-select';
import { WxNotification } from '../notification/notification';

export interface InviteMember {
  name: string;
  email: string;
  role: 'viewer' | 'editor' | 'admin';
  message: string;
}

/**
 * EXAMPLE of a modal with a form (Storybook, fake data). The pattern to copy:
 *
 *  1. Your own component with <wx-dialog> as the frame and a <form> inside.
 *  2. Model in a signal + Signal Forms (form(), validators, [formField]).
 *  3. Errors are only shown after touching the field or trying to submit.
 *  4. On submit: button with [loading], the dialog cannot be closed
 *     (disableClose) and a server failure is shown inside, without losing the input.
 *  5. It closes with the result: dialogRef.close(value). Whoever opened it decides
 *     what to do (toast, refresh…).
 *
 * In the app, the submission is done by a data-access/ function (see CreateCollectionDialog +
 * injectCreateCollection); here it is simulated so the story is self-contained.
 * The limits (required, maxLength…) go in the form schema.
 */
@Component({
  selector: 'story-example-form-dialog',
  imports: [
    FormField,
    WxButton,
    WxDialog,
    WxDialogActions,
    WxField,
    WxInput,
    WxNativeSelect,
    WxNotification,
  ],
  template: `
    <wx-dialog
      heading="Invite member"
      description="They will receive an email to join the project."
    >
      <form id="example-form" class="grid gap-5" (submit)="submit($event)" novalidate>
        <div class="grid gap-5 sm:grid-cols-2">
          <wx-field label="Name" [error]="errorOf('name')">
            <input wxInput [formField]="f.name" autocomplete="off" />
          </wx-field>
          <wx-field label="Email" [error]="errorOf('email')">
            <input wxInput type="email" [formField]="f.email" autocomplete="off" />
          </wx-field>
        </div>
        <wx-field label="Role" hint="Admins can manage members and billing.">
          <select wxNativeSelect [formField]="f.role">
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </wx-field>
        <wx-field label="Message" hint="Optional">
          <textarea wxInput rows="3" [formField]="f.message"></textarea>
        </wx-field>
        @if (serverError()) {
          <wx-notification tone="danger">{{ serverError() }}</wx-notification>
        }
      </form>
      <div wxDialogActions>
        <button
          type="button"
          wxButton
          appearance="outline"
          [disabled]="saving()"
          (click)="ref.close()"
        >
          Cancel
        </button>
        <button type="submit" form="example-form" wxButton [loading]="saving()">Send invite</button>
      </div>
    </wx-dialog>
  `,
})
export class ExampleFormDialog {
  protected readonly ref = inject<DialogRef<InviteMember>>(DialogRef);

  private readonly model = signal<InviteMember>({
    name: '',
    email: '',
    role: 'viewer',
    message: '',
  });
  protected readonly f = form(this.model, (path) => {
    required(path.name, { message: 'The name is required.' });
    required(path.email, { message: 'The email is required.' });
    email(path.email, { message: 'Enter a valid email.' });
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal('');
  private readonly submitted = signal(false);
  private attempts = 0;

  /** Reads signals: the template repaints by itself when they change. */
  protected errorOf(field: 'name' | 'email'): string | undefined {
    const state = this.f[field]();
    return (state.touched() || this.submitted()) && state.invalid()
      ? state.errors()[0]?.message
      : undefined;
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);
    if (this.f().invalid() || this.saving()) return;
    this.saving.set(true);
    this.ref.disableClose = true;
    this.serverError.set('');
    try {
      // Simulation: the first submission fails to show the server error.
      await new Promise((resolve) => setTimeout(resolve, 800));
      if (this.attempts++ === 0) throw new Error('conflict');
      this.ref.close(this.model());
    } catch {
      this.serverError.set('The invite could not be sent. Please try again.');
    } finally {
      this.saving.set(false);
      this.ref.disableClose = false;
    }
  }
}
