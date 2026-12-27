/** The rule a new password breaks. */
export type PasswordRule = 'too_short' | 'too_long' | 'equals_name' | 'equals_current';

/** Why nobody was signed in. */
export type SignInFailure =
  /** Name or password is wrong. */
  | { readonly kind: 'rejected' }
  /** Too many attempts; the next one is possible after this time. */
  | { readonly kind: 'wait'; readonly seconds: number }
  /** The server cannot be reached or does not answer as agreed. */
  | { readonly kind: 'failed' };

/** Why the password is still the old one; `rejected` means that the current password is wrong. */
export type PasswordFailure =
  SignInFailure | { readonly kind: 'rule'; readonly rule: PasswordRule };
