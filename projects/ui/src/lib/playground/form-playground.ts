import { JsonPipe } from '@angular/common';
import { Component, computed, resource, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import {
  WxAvatar,
  WxBadge,
  WxButton,
  WxCard,
  WxCheckbox,
  WxCombobox,
  WxField,
  WxHighlight,
  WxInput,
  WxOptionTemplate,
  WxPageHeader,
  WxSelect,
  WxSelectedTemplate,
  WxSwitch,
  wxSearch,
} from '@wernyx/ui';
import {
  COUNTRIES,
  Country,
  LANGUAGES,
  SAVED_ASSIGNMENT,
  User,
  fakeSearchUsers,
} from './story-fixtures';

@Component({
  selector: 'story-form-playground',
  imports: [
    JsonPipe,
    FormField,
    WxAvatar,
    WxBadge,
    WxButton,
    WxCard,
    WxCheckbox,
    WxCombobox,
    WxField,
    WxHighlight,
    WxInput,
    WxOptionTemplate,
    WxPageHeader,
    WxSelect,
    WxSelectedTemplate,
    WxSwitch,
  ],
  templateUrl: './form-playground.html',
})
/**
 * Form showcase for Storybook (story "Testing/Form playground").
 * Uses fake data from story-fixtures.ts: NOT imported from the app.
 * The Playwright component tests (e2e/components) run against it.
 */
export class FormPlayground {
  protected readonly notifyDone = signal(true);
  protected readonly weekly = signal(false);
  protected readonly security = signal(true);

  // ---------- Form with Signal Forms ----------
  // The model only holds what is sent to the server: codes and ids, not objects.
  protected readonly assignment = signal({
    countryCode: null as string | null,
    language: null as string | null,
    ownerId: null as number | null,
  });

  // form() creates a field tree from the signal; the 2nd argument holds the rules.
  protected readonly f = form(this.assignment, (path) => {
    required(path.ownerId, { message: 'Choose an owner' });
  });

  /** Error message for <wx-field>, only once the user has visited the field. */
  protected readonly ownerError = computed(() => {
    const state = this.f.ownerId();
    return state.touched() && state.invalid() ? state.errors()[0]?.message : undefined;
  });

  // ---------- Data for the selects ----------
  protected readonly countries = COUNTRIES;
  protected readonly languages = LANGUAGES;

  // Functions for the components. They are properties (not methods) so they can be
  // passed without losing `this` and so Angular does not recreate them on every render.
  protected readonly countryCode = (country: Country) => country.code;
  protected readonly countryName = (country: Country) => country.name;
  protected readonly userId = (user: User) => user.id;
  protected readonly userName = (user: User) => user.name;
  protected readonly isBlocked = (user: User) => !!user.blocked;

  /**
   * Remote search. Here we use Angular's resource() with a fake API; with
   * TanStack Query only the inside would change (see search-source.ts).
   */
  protected readonly owners = wxSearch(({ query, enabled }) => {
    const users = resource({
      // params undefined = do nothing (so it does not search until the dropdown opens)
      params: () => (enabled() ? { q: query() } : undefined),
      loader: ({ params, abortSignal }) => fakeSearchUsers(params.q, abortSignal),
    });
    return {
      options: () => users.value(),
      loading: () => users.isLoading(),
      error: () => users.error(),
    };
  });

  /** The full selected user, thanks to [(item)]. The form only holds its id. */
  protected readonly owner = signal<User | null>(null);

  protected loadSaved(): void {
    // Simulates opening an edit form: the id arrives and, separately, the object to render it.
    this.owner.set(SAVED_ASSIGNMENT.owner);
    this.assignment.set({
      countryCode: SAVED_ASSIGNMENT.countryCode,
      language: SAVED_ASSIGNMENT.language,
      ownerId: SAVED_ASSIGNMENT.ownerId,
    });
  }

  // ---------- Button with loading ----------
  protected readonly saving = signal(false);
  protected readonly saveCount = signal(0);
  protected readonly savedMessage = computed(() =>
    this.saveCount() > 0 && !this.saving() ? `Changes saved (${this.saveCount()})` : '',
  );

  protected save(): void {
    // Simulates a 1.5 s request. While it lasts, wxButton ignores clicks:
    // saveCount only goes up by 1 even if the user clicks several times.
    this.saving.set(true);
    setTimeout(() => {
      this.saving.set(false);
      this.saveCount.update((count) => count + 1);
    }, 1500);
  }

  protected reset(): void {
    this.assignment.set({ countryCode: null, language: null, ownerId: null });
    this.f().reset(); // also clears "touched"
  }
}
