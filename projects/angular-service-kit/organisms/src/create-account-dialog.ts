import { Component, inject, signal } from '@angular/core';
import {
  type FieldTree,
  form,
  FormField,
  FormRoot,
  pattern,
  required,
} from '@angular/forms/signals';
import { MAT_DIALOG_DATA, MatDialogContent, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { type AccountRole, AccountsStore, createStartPassword } from 'angular-service-kit/accounts';
import { Notice } from 'angular-service-kit/molecules';
import { NameField } from 'angular-service-kit/molecules/name-field';
import { type AccountManagerLabels, textForFailure } from './account-labels';
import { DialogActions } from './dialog-actions';
import { focusFirstError, hintAt, NOT_ONLY_SPACES } from './form-failures';
import { StartPassword } from './start-password';

/** What the dialog for a new account needs to know. */
export interface CreateAccountData {
  readonly labels: AccountManagerLabels;
  /** The first one is chosen. */
  readonly roles: readonly AccountRole[];
}

interface Wanted {
  readonly name: string;
  readonly role: string;
}

interface Created {
  readonly name: string;
  readonly password: string;
}

/** Creates an account and shows its start password. */
@Component({
  selector: 'kit-create-account-dialog',
  imports: [
    DialogActions,
    FormField,
    FormRoot,
    MatDialogContent,
    MatDialogTitle,
    MatFormField,
    MatInput,
    MatLabel,
    NameField,
    Notice,
    StartPassword,
  ],
  templateUrl: './create-account-dialog.html',
  styleUrl: './dialog.css',
})
export class CreateAccountDialog {
  private readonly accounts = inject(AccountsStore);
  protected readonly data = inject<CreateAccountData>(MAT_DIALOG_DATA);
  protected readonly texts: AccountManagerLabels['createDialog'] = this.data.labels.createDialog;
  private readonly wanted = signal<Wanted>({ name: '', role: this.data.roles[0]?.value ?? '' });
  protected readonly failure = signal<string | undefined>(undefined);
  protected readonly created = signal<Created | undefined>(undefined);

  protected readonly fields = form(
    this.wanted,
    (path) => {
      required(path.name, { message: this.texts.nameMissing });
      pattern(path.name, NOT_ONLY_SPACES, { message: this.texts.nameMissing });
    },
    { submission: { action: (fields) => this.create(fields), onInvalid: focusFirstError } },
  );

  /** Answers with the hint for the name when another one is needed. */
  private async create(fields: FieldTree<Wanted>) {
    const { role, ...entered } = this.wanted();
    const name = entered.name.trim();
    const password = createStartPassword();
    // Empty, the message keeps its place, and the same one is read again.
    this.failure.update((text) => text && '');
    const failure = await this.accounts.create({ name, role, password });
    switch (failure) {
      case undefined:
        this.created.set({ name, password });
        return undefined;
      case 'name_taken':
        this.failure.set(undefined);
        return hintAt(fields.name, this.texts.nameTaken);
      case 'invalid_name':
        this.failure.set(undefined);
        return hintAt(fields.name, this.texts.nameInvalid);
      case 'last_admin':
      case 'failed':
        this.failure.set(textForFailure(failure, this.data.labels));
        return undefined;
    }
  }
}
