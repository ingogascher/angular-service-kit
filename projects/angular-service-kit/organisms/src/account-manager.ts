import { Component, input } from '@angular/core';
import type { AccountRole } from 'angular-service-kit/accounts';
import type { AccountManagerLabels } from './account-labels';

export type { AccountManagerLabels } from './account-labels';

/** Lists the accounts of an app, creates new ones and changes them. */
@Component({ selector: 'kit-account-manager', template: '' })
export class AccountManager {
  readonly labels = input.required<AccountManagerLabels>();
  /** The first one is chosen for a new account. */
  readonly roles = input.required<readonly AccountRole[]>();
}
