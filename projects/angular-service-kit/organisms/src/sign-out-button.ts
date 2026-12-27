import { Component, inject, input, signal } from '@angular/core';
import { BusyButton, Notice } from 'angular-service-kit/molecules';
import { SessionStore } from 'angular-service-kit/session';

/** The texts of the button in the language of the app. */
export interface SignOutLabels {
  readonly signOut: string;
  /** Signing out did not work, the person is still signed in. */
  readonly signOutFailed: string;
}

/** Signs the person out on this device; says so when it does not work. */
@Component({
  selector: 'kit-sign-out-button',
  imports: [BusyButton, Notice],
  template: `
    <kit-notice [text]="failed() ? labels().signOutFailed : undefined" />
    <kit-busy-button
      appearance="outlined"
      [text]="labels().signOut"
      [busy]="busy()"
      (pressed)="signOut()"
    />
  `,
  styleUrl: './sign-out-button.css',
})
export class SignOutButton {
  readonly labels = input.required<SignOutLabels>();

  protected readonly busy = signal(false);
  protected readonly failed = signal(false);
  private readonly session = inject(SessionStore);

  protected async signOut(): Promise<void> {
    this.failed.set(false);
    this.busy.set(true);
    const done = await this.session.signOut();
    this.busy.set(false);
    this.failed.set(!done);
  }
}
