import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, computed, inject, Injector, input, signal, viewChild } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatProgressBar } from '@angular/material/progress-bar';
import {
  type Account,
  type AccountFailure,
  type AccountRole,
  AccountsStore,
} from 'angular-service-kit/accounts';
import { type Focusable, openDialog } from 'angular-service-kit/dialog';
import { Notice, RetryMessage } from 'angular-service-kit/molecules';
import {
  type AccountDialogData,
  type AccountManagerLabels,
  textForFailure,
} from './account-labels';
import { type CreateAccountData, CreateAccountDialog } from './create-account-dialog';
import { DeleteAccountDialog } from './delete-account-dialog';
import { ResetPasswordDialog } from './reset-password-dialog';

export type { AccountManagerLabels } from './account-labels';

/** Lists the accounts of an app, creates new ones and changes them. The server decides who may do that. */
@Component({
  selector: 'kit-account-manager',
  imports: [
    MatButton,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MatProgressBar,
    Notice,
    RetryMessage,
  ],
  templateUrl: './account-manager.html',
  styleUrls: ['../../molecules/src/line-icon.css', './account-manager.css'],
  providers: [AccountsStore],
})
export class AccountManager {
  readonly labels = input.required<AccountManagerLabels>();
  /** The first one is chosen for a new account. */
  readonly roles = input.required<readonly AccountRole[]>();

  protected readonly store = inject(AccountsStore);
  private readonly injector = inject(Injector);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly create = viewChild<MatButton>('create');
  protected readonly roleTexts = computed(
    () => new Map(this.roles().map(({ value, text }) => [value, text])),
  );
  /** A change is under way; until it is done, no other one starts. */
  protected readonly changing = signal(false);
  /** What went wrong with the last change, shown at its account. */
  protected readonly failure = signal<{ readonly id: string; readonly text: string } | undefined>(
    undefined,
  );

  protected openForm(): void {
    const data: CreateAccountData = { labels: this.labels(), roles: this.roles() };
    openDialog(this.injector, CreateAccountDialog, { data });
  }

  protected changeRole(account: Account, { value }: AccountRole): Promise<void> {
    return this.follow(account, this.store.changeRole(account, value));
  }

  protected toggleBlock(account: Account): Promise<void> {
    return this.follow(
      account,
      account.active ? this.store.block(account) : this.store.unblock(account),
    );
  }

  protected askToReset(account: Account, focusAfterwards: Focusable): void {
    openDialog(this.injector, ResetPasswordDialog, { data: this.about(account), focusAfterwards });
  }

  protected askToDelete(account: Account, menu: Focusable): void {
    const focusAfterwards = {
      focus: () => {
        const isListed = this.store.accounts()?.some(({ id }) => id === account.id) === true;
        (isListed ? menu : this.create())?.focus();
      },
    };
    openDialog(this.injector, DeleteAccountDialog, { data: this.about(account), focusAfterwards });
  }

  private about(account: Account): AccountDialogData {
    this.failure.set(undefined);
    return { labels: this.labels(), account };
  }

  private async follow(account: Account, change: Promise<AccountFailure | undefined>) {
    this.failure.set(undefined);
    this.changing.set(true);
    const failure = await change;
    this.changing.set(false);
    if (failure === undefined) {
      await this.announce(account.id);
    } else {
      this.failure.set({ id: account.id, text: textForFailure(failure, this.labels()) });
    }
  }

  /** The change shows only in the row, away from the focus: screen readers read what the row says now. */
  private async announce(changed: string): Promise<void> {
    const account = this.store.accounts()?.find(({ id }) => id === changed);
    if (account !== undefined) {
      const role = this.roleTexts().get(account.role) ?? account.role;
      const state = account.active ? [role] : [role, this.labels().blocked];
      await this.announcer.announce([account.name, ...state].join(', '));
    }
  }
}
