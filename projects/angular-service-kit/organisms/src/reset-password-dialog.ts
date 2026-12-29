import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogContent, MatDialogTitle } from '@angular/material/dialog';
import { AccountsStore, createStartPassword } from 'angular-service-kit/accounts';
import { Notice } from 'angular-service-kit/molecules';
import { type AccountDialogData, textForFailure } from './account-labels';
import { DialogActions } from './dialog-actions';
import { StartPassword } from './start-password';

/** Asks before the password of an account is replaced, and shows the new start password. */
@Component({
  selector: 'kit-reset-password-dialog',
  imports: [DialogActions, MatDialogContent, MatDialogTitle, Notice, StartPassword],
  templateUrl: './reset-password-dialog.html',
  styleUrl: './dialog.css',
})
export class ResetPasswordDialog {
  private readonly accounts = inject(AccountsStore);
  protected readonly data = inject<AccountDialogData>(MAT_DIALOG_DATA);
  protected readonly texts: AccountDialogData['labels']['resetDialog'] =
    this.data.labels.resetDialog;
  protected readonly busy = signal(false);
  protected readonly failure = signal<string | undefined>(undefined);
  protected readonly password = signal<string | undefined>(undefined);

  protected async reset(): Promise<void> {
    // A double click comes before the button is locked; a second password would replace the one shown.
    if (this.busy()) {
      return;
    }
    const password = createStartPassword();
    // Empty, the message keeps its place, and the same one is read again.
    this.failure.update((text) => text && '');
    this.busy.set(true);
    const failure = await this.accounts.resetPassword(this.data.account, password);
    this.busy.set(false);
    if (failure === undefined) {
      this.password.set(password);
    } else {
      this.failure.set(textForFailure(failure, this.data.labels));
    }
  }
}
