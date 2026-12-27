import { Component, input } from '@angular/core';

/** The texts of the button in the language of the app. */
export interface SignOutLabels {
  readonly signOut: string;
  /** Signing out did not work, the person is still signed in. */
  readonly signOutFailed: string;
}

/** Signs the person out on this device. */
@Component({
  selector: 'kit-sign-out-button',
  template: '',
})
export class SignOutButton {
  readonly labels = input.required<SignOutLabels>();
}
