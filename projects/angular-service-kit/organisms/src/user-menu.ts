import { CdkTrapFocus } from '@angular/cdk/a11y';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  type ConnectedPosition,
} from '@angular/cdk/overlay';
import { Component, inject, input, signal } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { SessionStore } from 'angular-service-kit/session';
import { SignOutButton, type SignOutLabels } from './sign-out-button';

/** The texts of the menu in the language of the app. */
export interface UserMenuLabels extends SignOutLabels {
  /** The name of the menu, read by screen readers and shown as a hint on its button. */
  readonly menu: string;
}

/** Below the button, both ending at the same edge of the page. */
const BELOW: ConnectedPosition[] = [
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8 },
];

/**
 * The name of the person who is signed in, settings the app puts inside, and signing out. It is a small dialog and no
 * `role="menu"`: a menu may hold nothing but commands, and takes the arrow keys from a switcher inside.
 */
@Component({
  selector: 'kit-user-menu',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, CdkTrapFocus, MatIconButton, SignOutButton],
  templateUrl: './user-menu.html',
  styleUrls: ['../../molecules/src/line-icon.css', './user-menu.css'],
})
export class UserMenu {
  readonly labels = input.required<UserMenuLabels>();

  protected readonly session = inject(SessionStore);
  protected readonly open = signal(false);
  protected readonly positions = BELOW;

  /** For a button of the app inside that leads somewhere else. */
  close(): void {
    this.open.set(false);
  }
}
