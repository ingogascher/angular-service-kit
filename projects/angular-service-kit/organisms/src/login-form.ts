import { afterNextRender, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, FormRoot, pattern, required } from '@angular/forms/signals';
import { MatDialog } from '@angular/material/dialog';
import { BusyButton, Notice } from 'angular-service-kit/molecules';
import { NameField } from 'angular-service-kit/molecules/name-field';
import {
  PasswordField,
  type PasswordFieldLabels,
} from 'angular-service-kit/molecules/password-field';
import { SessionStore } from 'angular-service-kit/session';
import { take } from 'rxjs';
import { type FailureLabels, focusFirstError, FormFailure, NOT_ONLY_SPACES } from './form-failures';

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
  imports: [BusyButton, FormRoot, NameField, Notice, PasswordField],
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
      const nameMissing = { message: () => this.labels().nameMissing };
      required(path.name, nameMissing);
      pattern(path.name, NOT_ONLY_SPACES, nameMissing);
      required(path.password, { message: () => this.labels().passwordMissing });
    },
    { submission: { action: () => this.signIn(), onInvalid: focusFirstError } },
  );

  constructor() {
    const dialogs = inject(MatDialog);
    const life = inject(DestroyRef);
    afterNextRender(() => {
      // The page the person was working on is gone, and the focus with it.
      if (this.session.ended()) {
        // At once without a dialog; one with a start password outlives the page and keeps the focus until it is closed.
        dialogs.afterAllClosed.pipe(take(1), takeUntilDestroyed(life)).subscribe(() => {
          this.fields.name().focusBoundControl();
        });
      }
    });
  }

  private async signIn(): Promise<undefined> {
    const { name, password } = this.credentials();
    this.failure.tryAgain();
    // Keyboards of phones add a space after a suggestion; in a password it may be meant.
    this.failure.show(await this.session.signIn(name.trim(), password));
  }
}
