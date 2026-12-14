import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { WxButton } from '../button/button';
import { WxField } from '../forms/field';
import { WxInput } from '../forms/input';
import { WxPasswordToggle } from '../forms/password-toggle';
import { I18n } from '../i18n/i18n';
import { TranslatePipe } from '../i18n/pipes';
import type { MessageKey } from '../i18n/translate';
import { WxNotification } from '../notification/notification';
import { WX_AUTH, type WxAuthError, type WxAuthOperation, type WxAuthResult } from './auth-port';

type Screen = 'sign-in' | 'sign-up' | 'confirm' | 'mfa' | 'new-password' | 'forgot' | 'reset';
type Field = 'email' | 'password' | 'code';
type Notice = { readonly tone: 'success' | 'warning'; readonly key: MessageKey };
/** Screen error: a translated text or, if the server is more specific, its message. */
type Problem = { readonly key: MessageKey } | { readonly text: string };

/** What each screen asks for and its title. */
const SCREENS: Readonly<
  Record<
    Screen,
    { title: MessageKey; submit: MessageKey; fields: readonly Field[]; newPassword: boolean }
  >
> = {
  'sign-in': {
    title: 'ui.auth.signIn.title',
    submit: 'ui.auth.signIn.submit',
    fields: ['email', 'password'],
    newPassword: false,
  },
  'sign-up': {
    title: 'ui.auth.signUp.title',
    submit: 'ui.auth.signUp.submit',
    fields: ['email', 'password'],
    newPassword: true,
  },
  confirm: {
    title: 'ui.auth.confirm.title',
    submit: 'ui.auth.confirm.submit',
    fields: ['code'],
    newPassword: false,
  },
  mfa: {
    title: 'ui.auth.mfa.title',
    submit: 'ui.auth.mfa.submit',
    fields: ['code'],
    newPassword: false,
  },
  'new-password': {
    title: 'ui.auth.forcedPassword.title',
    submit: 'ui.auth.forcedPassword.submit',
    fields: ['password'],
    newPassword: true,
  },
  forgot: {
    title: 'ui.auth.forgot.title',
    submit: 'ui.auth.forgot.submit',
    fields: ['email'],
    newPassword: false,
  },
  reset: {
    title: 'ui.auth.reset.title',
    submit: 'ui.auth.reset.submit',
    fields: ['code', 'password'],
    newPassword: true,
  },
};

/** Stable server code → text. Anything not listed here gets the generic message. */
const ERRORS: ReadonlyMap<string, MessageKey> = new Map<string, MessageKey>([
  ['invalid_credentials', 'ui.auth.errors.invalidCredentials'],
  ['invalid_code', 'ui.auth.errors.invalidCode'],
  ['rate_limited', 'ui.auth.errors.rateLimited'],
  ['auth_unavailable', 'ui.auth.errors.unavailable'],
  ['network_error', 'ui.auth.errors.unavailable'],
  ['unsupported_step', 'ui.auth.errors.unsupportedStep'],
  ['auth_feature_disabled', 'ui.auth.errors.notAvailable'],
  ['invalid_request', 'ui.auth.errors.invalid'],
  ['auth_not_ready', 'ui.auth.errors.notReady'],
]);

/** Notice when returning to "Sign in", depending on where you come from. */
const NOTICE_AFTER: Partial<Record<Screen, MessageKey>> = {
  'sign-up': 'ui.auth.notices.signUp',
  confirm: 'ui.auth.notices.confirmed',
  'new-password': 'ui.auth.notices.passwordChanged',
  reset: 'ui.auth.notices.passwordChanged',
};

/**
 * Full access flow: sign in, sign up, confirm the email, MFA, new password
 * and password recovery. All the logic is here and on the server; the app only provides the
 * look (usually inside <wx-auth-layout>) and wires the WX_AUTH port:
 *
 *   providers: [provideWxAuthSession(), provideWxAuth(() => inject(WxAuthSession))]
 *
 *   <wx-auth-layout product="console">
 *     <wx-sign-in (signedIn)="…" />
 *   </wx-auth-layout>
 *
 * The server decides which screen comes next (`step`); the options offered depend on what
 * the provider supports (`capabilities`). It never reveals whether an account exists: the
 * texts are the same either way.
 *
 * Security and accessibility: correct autocomplete (password managers and
 * `one-time-code`), passwords and codes are cleared when the screen changes,
 * errors are announced (role="alert") and focus goes to the first field of each step.
 */
@Component({
  selector: 'wx-sign-in',
  imports: [WxButton, WxField, WxInput, WxPasswordToggle, WxNotification, TranslatePipe],
  host: { class: 'block' },
  template: `
    <h1 class="m-0 text-2xl font-bold">{{ title() | t }}</h1>
    @switch (screen()) {
      @case ('confirm') {
        <p class="m-0 mt-2 text-sm text-fg-muted">{{ sentText() }}</p>
      }
      @case ('mfa') {
        <p class="m-0 mt-2 text-sm text-fg-muted">
          {{ method() === 'totp' ? ('ui.auth.mfa.totp' | t) : sentText() }}
        </p>
      }
      @case ('reset') {
        <p class="m-0 mt-2 text-sm text-fg-muted">{{ sentText() }}</p>
      }
      @case ('new-password') {
        <p class="m-0 mt-2 text-sm text-fg-muted">{{ 'ui.auth.forcedPassword.intro' | t }}</p>
      }
      @case ('forgot') {
        <p class="m-0 mt-2 text-sm text-fg-muted">{{ 'ui.auth.forgot.intro' | t }}</p>
      }
    }

    @if (notice(); as notice) {
      <wx-notification class="mt-6" [tone]="notice.tone">{{ notice.key | t }}</wx-notification>
    }
    @if (problemText(); as text) {
      <wx-notification class="mt-6" tone="danger">{{ text }}</wx-notification>
    }

    <form class="mt-6 grid gap-4" novalidate (submit)="submit($event)">
      @if (asks('email')) {
        <wx-field [label]="'ui.auth.email' | t" [error]="fieldError('email')">
          <input
            wxInput
            #emailInput
            type="email"
            autocomplete="username"
            inputmode="email"
            [value]="email()"
            (input)="email.set(emailInput.value)"
          />
        </wx-field>
      }
      @if (asks('code')) {
        <wx-field [label]="'ui.auth.code' | t" [error]="fieldError('code')">
          <input
            wxInput
            #codeInput
            autocomplete="one-time-code"
            inputmode="numeric"
            [value]="code()"
            (input)="code.set(codeInput.value)"
          />
        </wx-field>
      }
      @if (asks('password')) {
        <wx-field
          [label]="(newPassword() ? 'ui.auth.newPassword' : 'ui.auth.password') | t"
          [hint]="passwordHint()"
          [error]="fieldError('password')"
        >
          <div class="relative">
            <input
              wxInput
              #passwordInput
              type="password"
              class="pr-11"
              [attr.autocomplete]="newPassword() ? 'new-password' : 'current-password'"
              [value]="password()"
              (input)="password.set(passwordInput.value)"
            />
            <button [wxPasswordToggle]="passwordInput"></button>
          </div>
        </wx-field>
      }

      <button wxButton type="submit" size="l" class="mt-2 w-full" [loading]="busy()">
        {{ submitLabel() | t }}
      </button>
    </form>

    <div class="mt-6 grid justify-items-center gap-2 text-sm text-fg-muted">
      @switch (screen()) {
        @case ('sign-in') {
          @if (auth.capabilities().passwordReset) {
            <button wxButton type="button" appearance="ghost" size="s" (click)="go('forgot')">
              {{ 'ui.auth.signIn.forgot' | t }}
            </button>
          }
          @if (auth.capabilities().signUp) {
            <p class="m-0">
              {{ 'ui.auth.signIn.noAccount' | t }}
              <button wxButton type="button" appearance="ghost" size="s" (click)="go('sign-up')">
                {{ 'ui.auth.signIn.signUp' | t }}
              </button>
            </p>
          }
        }
        @case ('sign-up') {
          <p class="m-0">
            {{ 'ui.auth.signUp.haveAccount' | t }}
            <button wxButton type="button" appearance="ghost" size="s" (click)="go('sign-in')">
              {{ 'ui.auth.signUp.signIn' | t }}
            </button>
          </p>
        }
        @default {
          <button wxButton type="button" appearance="ghost" size="s" (click)="go('sign-in')">
            {{ 'ui.auth.back' | t }}
          </button>
        }
      }
    </div>
  `,
})
export class WxSignIn {
  /** The server has opened the session (the cookie is already set). */
  readonly signedIn = output<void>();

  protected readonly auth = inject(WX_AUTH);
  private readonly i18n = inject(I18n);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly screen = signal<Screen>('sign-in');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly code = signal('');
  protected readonly busy = signal(false);
  protected readonly notice = signal<Notice | null>(null);
  private readonly problem = signal<Problem | null>(null);
  private readonly invalid = signal<ReadonlySet<Field>>(new Set());
  private readonly fieldIssues = signal<ReadonlyMap<Field, string>>(new Map());
  protected readonly method = signal<'totp' | 'sms' | 'email'>('totp');
  private readonly destination = signal<string | undefined>(undefined);
  private readonly hint = signal<string | undefined>(undefined);

  protected readonly title = computed(() => SCREENS[this.screen()].title);
  protected readonly submitLabel = computed(() => SCREENS[this.screen()].submit);
  /** The password being typed is new (sign-up, forced change or recovery). */
  protected readonly newPassword = computed(() => SCREENS[this.screen()].newPassword);
  protected readonly passwordHint = computed(() => {
    if (!this.newPassword()) return undefined;
    const hint = this.hint();
    if (hint) return hint;
    const policy = this.auth.passwordPolicy();
    return policy
      ? this.i18n.t('ui.auth.passwordRule', { min: policy.min, max: policy.max })
      : undefined;
  });
  protected readonly sentText = computed(() => {
    const destination = this.destination();
    return destination
      ? this.i18n.t('ui.auth.codeSent', { destination })
      : this.i18n.t('ui.auth.codeSentGeneric');
  });
  protected readonly problemText = computed(() => {
    const problem = this.problem();
    if (!problem) return null;
    return 'key' in problem ? this.i18n.t(problem.key) : problem.text;
  });

  protected asks(field: Field): boolean {
    return SCREENS[this.screen()].fields.includes(field);
  }

  protected fieldError(field: Field): string | undefined {
    if (!this.invalid().has(field)) return undefined;
    const issue = this.fieldIssues().get(field);
    if (issue) return issue;
    if (field === 'code') return this.i18n.t('ui.auth.errors.code');
    if (field === 'email')
      return this.i18n.t(this.email().trim() ? 'ui.auth.errors.email' : 'ui.auth.errors.required');
    if (!this.password()) return this.i18n.t('ui.auth.errors.required');
    const policy = this.auth.passwordPolicy();
    return policy
      ? this.i18n.t('ui.auth.passwordRule', { min: policy.min, max: policy.max })
      : this.i18n.t('ui.auth.errors.invalid');
  }

  protected go(screen: Screen, notice: Notice | null = null): void {
    this.screen.set(screen);
    // Nothing secret survives a screen change.
    this.password.set('');
    this.code.set('');
    this.problem.set(null);
    this.invalid.set(new Set());
    this.fieldIssues.set(new Map());
    this.notice.set(notice);
    this.hint.set(undefined);
    this.focusFirst();
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.auth.contractReady()) {
      this.problem.set({ key: 'ui.auth.errors.notReady' });
      return;
    }
    if (this.busy() || !this.validate()) return;
    const from = this.screen();
    this.busy.set(true);
    this.problem.set(null);
    this.notice.set(null);
    try {
      this.handle(from, await this.send(from));
    } finally {
      this.busy.set(false);
    }
  }

  private send(screen: Screen): Promise<WxAuthResult> {
    const email = this.email();
    const password = this.password();
    const code = this.code();
    switch (screen) {
      case 'sign-in':
        return this.auth.signIn({ email, password });
      case 'sign-up':
        return this.auth.signUp({ email, password });
      case 'confirm':
        return this.auth.confirmSignUp({ email, code });
      case 'mfa':
        return this.auth.respond({ code });
      case 'new-password':
        return this.auth.respond({ newPassword: password });
      case 'forgot':
        return this.auth.forgotPassword({ email });
      case 'reset':
        return this.auth.resetPassword({ email, code, password });
    }
  }

  private handle(from: Screen, result: WxAuthResult): void {
    if (!result.ok) return this.fail(result.error);
    const { step } = result;
    switch (step.step) {
      case 'signed_in':
        this.password.set('');
        this.code.set('');
        this.signedIn.emit();
        return;
      case 'confirm_sign_up':
        this.go('confirm');
        this.destination.set(step.destination);
        return;
      case 'mfa':
        this.go('mfa');
        this.method.set(step.method);
        this.destination.set(step.destination);
        return;
      case 'new_password':
        this.go('new-password');
        this.hint.set(step.hint);
        return;
      case 'reset_code_sent':
        this.go('reset');
        this.destination.set(step.destination);
        return;
      case 'sign_in': {
        const key = NOTICE_AFTER[from];
        this.go('sign-in', key ? { tone: 'success', key } : null);
        return;
      }
    }
  }

  private fail(error: WxAuthError): void {
    if (error.code === 'flow_expired') {
      this.go('sign-in', { tone: 'warning', key: 'ui.auth.notices.expired' });
      return;
    }
    // Only the provider knows the password policy: its message is the only specific one.
    this.problem.set(
      error.code === 'password_policy'
        ? { text: error.message }
        : { key: ERRORS.get(error.code) ?? 'ui.auth.errors.generic' },
    );
    if (error.issues?.length) {
      const issues = new Map<Field, string>();
      for (const issue of error.issues) {
        const field = issue.path[0];
        const mapped = field === 'newPassword' ? 'password' : field;
        if (
          (mapped === 'email' || mapped === 'password' || mapped === 'code') &&
          !issues.has(mapped)
        )
          issues.set(mapped, issue.message);
      }
      this.fieldIssues.set(issues);
      this.invalid.set(new Set(issues.keys()));
      if (issues.size !== error.issues.length) this.problem.set({ key: 'ui.auth.errors.invalid' });
    }
    if (error.code === 'invalid_credentials') this.password.set('');
    if (error.code === 'invalid_code') this.code.set('');
  }

  private validate(): boolean {
    const screen = this.screen();
    const operation: WxAuthOperation =
      screen === 'sign-in'
        ? 'signIn'
        : screen === 'sign-up'
          ? 'signUp'
          : screen === 'confirm'
            ? 'confirmSignUp'
            : screen === 'forgot'
              ? 'forgotPassword'
              : screen === 'reset'
                ? 'resetPassword'
                : 'challenge';
    const input =
      screen === 'sign-in' || screen === 'sign-up'
        ? { email: this.email(), password: this.password() }
        : screen === 'confirm'
          ? { email: this.email(), code: this.code() }
          : screen === 'mfa'
            ? { code: this.code() }
            : screen === 'new-password'
              ? { newPassword: this.password() }
              : screen === 'forgot'
                ? { email: this.email() }
                : { email: this.email(), code: this.code(), password: this.password() };
    const errors = this.auth.validate(operation, input);
    const invalid = new Set<Field>();
    this.fieldIssues.set(new Map());
    for (const issue of errors) {
      const field = issue.path[0];
      if (
        field === 'email' ||
        field === 'password' ||
        field === 'newPassword' ||
        field === 'code'
      ) {
        const mapped = field === 'newPassword' ? 'password' : field;
        invalid.add(mapped);
      }
    }
    this.invalid.set(invalid);
    if (errors.length > invalid.size) this.problem.set({ key: 'ui.auth.errors.invalid' });
    if (invalid.size) this.focusFirst('[aria-invalid="true"]');
    return errors.length === 0;
  }

  private focusFirst(selector = 'input'): void {
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLInputElement>(selector)?.focus(),
      {
        injector: this.injector,
      },
    );
  }
}
