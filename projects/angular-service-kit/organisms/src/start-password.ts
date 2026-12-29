import { Clipboard } from '@angular/cdk/clipboard';
import { afterNextRender, Component, inject, input, signal, viewChild } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { keepOpen } from 'angular-service-kit/dialog';
import { Notice } from 'angular-service-kit/molecules';
import type { StartPasswordLabels } from './account-labels';

/**
 * The start password of an account, the last step of a dialog. It cannot be shown again, so the dialog no longer closes by
 * a click beside it, by Escape or together with the page.
 */
@Component({
  selector: 'kit-start-password',
  imports: [MatButton, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogTitle, Notice],
  templateUrl: './start-password.html',
  styleUrls: ['./dialog.css', './start-password.css'],
})
export class StartPassword {
  readonly labels = input.required<StartPasswordLabels>();
  /** Whose password it is. */
  readonly name = input.required<string>();
  readonly password = input.required<string>();

  protected readonly copied = signal(false);
  private readonly clipboard = inject(Clipboard);
  private readonly copy = viewChild.required<MatButton>('copy');

  constructor() {
    keepOpen(inject(MatDialogRef));
    // The button that led here is gone, and the focus with it.
    afterNextRender(() => {
      this.copy().focus();
    });
  }

  protected copyPassword(): void {
    this.copied.set(this.clipboard.copy(this.password()));
  }
}
