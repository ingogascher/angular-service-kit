import type { Account, AccountFailure } from 'angular-service-kit/accounts';
import type { RetryLabels } from 'angular-service-kit/molecules';

/** The texts around a new start password; it is shown only once. */
export interface StartPasswordLabels {
  readonly title: (name: string) => string;
  /** The person has to change it when they sign in for the first time. */
  readonly hint: string;
  readonly copy: string;
  readonly copied: string;
  readonly close: string;
}

/** The texts of the form for a new account. */
interface CreateAccountLabels {
  readonly title: string;
  readonly name: string;
  readonly role: string;
  readonly create: string;
  readonly nameMissing: string;
  readonly nameTaken: string;
  /** The name has characters the server does not allow. */
  readonly nameInvalid: string;
}

/** The texts of the question before a password is replaced. */
interface ResetPasswordLabels {
  readonly title: (name: string) => string;
  /** What follows from it. */
  readonly question: string;
  readonly reset: string;
}

/** The texts of the question before an account is deleted. */
interface DeleteAccountLabels {
  readonly title: (name: string) => string;
  /** All data of the person are lost. */
  readonly warning: string;
  /** The field the name has to be entered in. */
  readonly name: string;
  readonly delete: string;
}

/** The texts of the accounts in the language of the app. */
export interface AccountManagerLabels {
  readonly loading: string;
  readonly loadFailed: RetryLabels;
  /** Opens the form for a new account. */
  readonly create: string;
  /** The name of the menu of an account, read by screen readers and shown as a hint on its button. */
  readonly menu: (name: string) => string;
  readonly blocked: string;
  readonly block: string;
  readonly unblock: string;
  readonly resetPassword: string;
  readonly delete: string;
  readonly cancel: string;
  /** It does not work at the moment. */
  readonly failed: string;
  /** Without this account nobody could manage the others. */
  readonly lastAdmin: string;
  readonly createDialog: CreateAccountLabels;
  readonly resetDialog: ResetPasswordLabels;
  readonly deleteDialog: DeleteAccountLabels;
  readonly startPassword: StartPasswordLabels;
}

/** What a dialog about one account needs to know. */
export interface AccountDialogData {
  readonly labels: AccountManagerLabels;
  readonly account: Account;
}

/** Says why nothing has changed, as far as no field is to blame. */
export const textForFailure = (failure: AccountFailure, labels: AccountManagerLabels): string =>
  failure === 'last_admin' ? labels.lastAdmin : labels.failed;
