import { afterNextRender, Component, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { BusyButton, Notice } from 'angular-service-kit/molecules';
import {
  PasswordField,
  type PasswordFieldLabels,
} from 'angular-service-kit/molecules/password-field';
import { SessionStore } from 'angular-service-kit/session';
import { type FailureLabels, focusFirstError, FormFailure } from './form-failures';

/** The texts of the form in the language of the app. */
export interface LoginLabels extends PasswordFieldLabels, FailureLabels {
  readonly name: string;
  readonly password: string;
  readonly signIn: string;
  readonly nameMissing: string;
  readonly passwordMissing: string;
  /** The session ended while the app was open. */
  readonly ended: string;
}

/** Signs a person in with name and password. */
@Component({
  selector: 'kit-login-form',
  imports: [
    BusyButton,
    FormField,
    FormRoot,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    Notice,
    PasswordField,
  ],
  templateUrl: './login-form.html',
  styleUrl: './form.css',
})
export class LoginForm {
  readonly labels = input.required<LoginLabels>();

  protected readonly session = inject(SessionStore);
  private readonly credentials = signal({ name: '', password: '' });
  protected readonly failure = new FormFailure(this.labels);

  protected readonly fields = form(
    this.credentials,
    (path) => {
      required(path.name, { message: () => this.labels().nameMissing });
      required(path.password, { message: () => this.labels().passwordMissing });
    },
    { submission: { action: () => this.signIn(), onInvalid: focusFirstError } },
  );

  constructor() {
    afterNextRender(() => {
      // The page the person was working on is gone, and the focus with it.
      if (this.session.ended()) {
        this.fields.name().focusBoundControl();
      }
    });
  }

  private async signIn(): Promise<undefined> {
    const { name, password } = this.credentials();
    this.failure.clear();
    this.failure.show(await this.session.signIn(name, password));
  }
}
