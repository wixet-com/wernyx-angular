/** Options of WxDialogs.confirm(). The texts arrive already translated. */
export interface ConfirmOptions {
  readonly heading: string;
  readonly message?: string;
  /** "Confirm" by default ("Delete" in confirmDelete). */
  readonly confirmLabel?: string;
  /** danger: red button and role="alertdialog". */
  readonly tone?: 'primary' | 'danger';
  /** If set, this exact text must be typed to enable the button. */
  readonly confirmText?: string;
  /**
   * What runs on confirm. The dialog waits (button with a spinner, it cannot be
   * closed), and if it fails it shows the error and stays open to retry.
   */
  readonly action?: () => Promise<unknown>;
  /** Error text for `action`; a generic one by default. */
  readonly errorMessage?: (error: unknown) => string;
}

/** Options of WxDialogs.prompt(). */
export interface PromptOptions {
  readonly heading: string;
  readonly description?: string;
  /** Field label; "Name" by default. */
  readonly label?: string;
  readonly placeholder?: string;
  readonly initialValue?: string;
  /** "Create" by default. */
  readonly submitLabel?: string;
  /** 255 by default. */
  readonly maxLength?: number;
  /** Extra validation: returns the error message or null. */
  readonly validate?: (value: string) => string | null;
  /** Same as in ConfirmOptions; receives the already trimmed value. */
  readonly action?: (value: string) => Promise<unknown>;
  readonly errorMessage?: (error: unknown) => string;
}
