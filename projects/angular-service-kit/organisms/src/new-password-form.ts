import { Component, inject, input, signal } from '@angular/core';
import { type FieldTree, form, FormRoot, required } from '@angular/forms/signals';
import { BusyButton, Notice } from 'angular-service-kit/molecules';
import {
  PasswordField,
  type PasswordFieldLabels,
} from 'angular-service-kit/molecules/password-field';
import { type PasswordRule, SessionStore } from 'angular-service-kit/session';
import { type FailureLabels, focusFirstError, FormFailure } from './form-failures';

/** The texts of the form in the language of the app; `rejected`: the current password is wrong. */
export interface NewPasswordLabels extends PasswordFieldLabels, FailureLabels {
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly change: string;
  readonly currentPasswordMissing: string;
  readonly newPasswordMissing: string;
  /** What the new password has to be like, shown before the first attempt. */
  readonly newPasswordHint?: string;
  /** Why the new password is not accepted. */
  readonly rules: Readonly<Record<PasswordRule, string>>;
}

interface Passwords {
  readonly current: string;
  readonly next: string;
}

/** Replaces the password somebody else gave this person. */
@Component({
  selector: 'kit-new-password-form',
  imports: [BusyButton, FormRoot, Notice, PasswordField],
  templateUrl: './new-password-form.html',
  styleUrl: './form.css',
})
export class NewPasswordForm {
  readonly labels = input.required<NewPasswordLabels>();

  protected readonly session = inject(SessionStore);
  private readonly passwords = signal<Passwords>({ current: '', next: '' });
  protected readonly failure = new FormFailure(this.labels);

  protected readonly fields = form(
    this.passwords,
    (path) => {
      required(path.current, { message: () => this.labels().currentPasswordMissing });
      required(path.next, { message: () => this.labels().newPasswordMissing });
    },
    { submission: { action: (fields) => this.change(fields), onInvalid: focusFirstError } },
  );

  /** Answers with the hint for the field that needs another value. */
  private async change(fields: FieldTree<Passwords>) {
    const { current, next } = this.passwords();
    this.failure.tryAgain();
    const failure = await this.session.changePassword(current, next);
    if (failure?.kind !== 'rule' && failure?.kind !== 'rejected') {
      this.failure.show(failure);
      return undefined;
    }
    this.failure.show(undefined);
    return failure.kind === 'rule'
      ? hintAt(fields.next, this.labels().rules[failure.rule])
      : hintAt(fields.current, this.labels().rejected);
  }
}

function hintAt(fieldTree: FieldTree<string>, message: string) {
  fieldTree().focusBoundControl();
  return { kind: 'refused', fieldTree, message };
}
