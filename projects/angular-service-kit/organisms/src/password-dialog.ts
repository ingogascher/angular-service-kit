import { Component, inject, viewChild } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  NewPasswordForm,
  type NewPasswordLabels,
} from 'angular-service-kit/organisms/new-password-form';
import { keepOpenWhile } from './keep-open';

/** How long the message stays; it asks for nothing. */
const MESSAGE_MS = 5000;

/** The texts of the dialog in the language of the app. */
export interface PasswordDialogLabels extends NewPasswordLabels {
  readonly title: string;
  readonly cancel: string;
  /** Shown for a moment after the dialog has closed. */
  readonly changed: string;
}

/** Changes the password of the person who is signed in, from any page: open it with `openDialog`, the texts are its data. */
@Component({
  selector: 'kit-password-dialog',
  imports: [MatButton, MatDialogClose, MatDialogContent, MatDialogTitle, NewPasswordForm],
  template: `
    <h2 mat-dialog-title>{{ labels.title }}</h2>
    <mat-dialog-content>
      <kit-new-password-form #form [labels]="labels" (changed)="finish()">
        <button matButton type="button" mat-dialog-close [disabled]="form.busy()">
          {{ labels.cancel }}
        </button>
      </kit-new-password-form>
    </mat-dialog-content>
  `,
  styleUrl: './dialog.css',
})
export class PasswordDialog {
  protected readonly labels = inject<PasswordDialogLabels>(MAT_DIALOG_DATA);
  private readonly dialog = inject(MatDialogRef);
  private readonly messages = inject(MatSnackBar);
  private readonly passwords = viewChild.required(NewPasswordForm);

  constructor() {
    keepOpenWhile(() => this.passwords().busy());
  }

  protected finish(): void {
    this.dialog.close();
    this.messages.open(this.labels.changed, undefined, { duration: MESSAGE_MS });
  }
}
