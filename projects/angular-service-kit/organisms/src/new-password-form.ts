import { Component, input } from '@angular/core';
import type { PasswordRule } from 'angular-service-kit/session';

/** The texts of the form in the language of the app. */
export interface NewPasswordLabels {
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly showPassword: string;
  readonly hidePassword: string;
  readonly change: string;
  readonly currentPasswordMissing: string;
  readonly newPasswordMissing: string;
  /** The current password is wrong. */
  readonly rejected: string;
  /** Why the new password is not accepted. */
  readonly rules: Readonly<Record<PasswordRule, string>>;
  /** Too many attempts; the next one is possible after these seconds. */
  readonly wait: (seconds: number) => string;
  /** Changing does not work at the moment. */
  readonly failed: string;
}

/** Replaces the password somebody else gave this person. */
@Component({
  selector: 'kit-new-password-form',
  template: '',
})
export class NewPasswordForm {
  readonly labels = input.required<NewPasswordLabels>();
}
