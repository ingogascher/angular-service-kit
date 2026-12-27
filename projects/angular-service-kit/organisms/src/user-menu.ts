import { Component, input } from '@angular/core';
import type { SignOutLabels } from './sign-out-button';

/** The texts of the menu in the language of the app. */
export interface UserMenuLabels extends SignOutLabels {
  /** The name of the menu, read by screen readers and shown as a hint on its button. */
  readonly menu: string;
}

/** The name of the person who is signed in, settings the app puts inside, and signing out. */
@Component({
  selector: 'kit-user-menu',
  template: '',
})
export class UserMenu {
  readonly labels = input.required<UserMenuLabels>();
}
