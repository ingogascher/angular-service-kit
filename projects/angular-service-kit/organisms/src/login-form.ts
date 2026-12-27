import { Component, input } from '@angular/core';

/** The texts of the form in the language of the app. */
export interface LoginLabels {
  readonly name: string;
  readonly password: string;
  readonly showPassword: string;
  readonly hidePassword: string;
  readonly signIn: string;
  readonly nameMissing: string;
  readonly passwordMissing: string;
  /** Name or password is wrong. */
  readonly rejected: string;
  /** Too many attempts; the next one is possible after these seconds. */
  readonly wait: (seconds: number) => string;
  /** Signing in does not work at the moment. */
  readonly failed: string;
  /** The session ended while the app was open. */
  readonly ended: string;
}

/** Signs a person in with name and password. */
@Component({
  selector: 'kit-login-form',
  template: '',
})
export class LoginForm {
  readonly labels = input.required<LoginLabels>();
}
