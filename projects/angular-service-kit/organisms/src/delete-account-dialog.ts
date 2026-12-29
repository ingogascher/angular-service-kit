import { Component, inject, signal } from '@angular/core';
import { form, FormRoot } from '@angular/forms/signals';
import {
  MAT_DIALOG_DATA,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { AccountsStore } from 'angular-service-kit/accounts';
import { Notice } from 'angular-service-kit/molecules';
import { NameField } from 'angular-service-kit/molecules/name-field';
import { type AccountDialogData, textForFailure } from './account-labels';
import { DialogActions } from './dialog-actions';

/** Deletes an account once its name has been entered. */
@Component({
  selector: 'kit-delete-account-dialog',
  imports: [DialogActions, FormRoot, MatDialogContent, MatDialogTitle, NameField, Notice],
  templateUrl: './delete-account-dialog.html',
  styleUrl: './dialog.css',
})
export class DeleteAccountDialog {
  private readonly accounts = inject(AccountsStore);
  private readonly dialog = inject(MatDialogRef);
  protected readonly data = inject<AccountDialogData>(MAT_DIALOG_DATA);
  protected readonly texts: AccountDialogData['labels']['deleteDialog'] =
    this.data.labels.deleteDialog;
  protected readonly entered = signal({ name: '' });
  protected readonly failure = signal<string | undefined>(undefined);

  protected readonly fields = form(this.entered, {
    submission: { action: () => this.delete() },
  });

  private async delete(): Promise<undefined> {
    // Empty, the message keeps its place, and the same one is read again.
    this.failure.update((text) => text && '');
    const failure = await this.accounts.delete(this.data.account);
    if (failure === undefined) {
      this.dialog.close();
    } else {
      this.failure.set(textForFailure(failure, this.data.labels));
    }
  }
}
