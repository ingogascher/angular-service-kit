import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { computed, inject, linkedSignal, Service } from '@angular/core';
import { fieldsOf } from 'angular-service-kit/session';
import { catchError, firstValueFrom, map, type Observable, of, throwError } from 'rxjs';
import { type Account, parseAccount, parseAccounts } from './account';

const TIMEOUT_MS = 10_000;
const ACCOUNTS = '/auth/users';
const REASONS = ['name_taken', 'invalid_name', 'last_admin'] as const;

/** Why nothing has changed; `failed`: the server cannot be reached or does not answer as agreed. */
export type AccountFailure = (typeof REASONS)[number] | 'failed';

/** What an admin decides about a new account. */
export interface NewAccount {
  readonly name: string;
  readonly role: string;
  readonly password: string;
}

function failureOf(error: unknown): AccountFailure {
  const answer = fieldsOf(error instanceof HttpErrorResponse ? error.error : undefined);
  return (
    REASONS.find((known) => known === answer['reason'] || known === answer['error']) ?? 'failed'
  );
}

/**
 * The accounts of the app and every change to them, for admins. Every change answers with the reason when it fails;
 * the list then stays as it was. Provided by the component that shows it, so that nobody else finds it in the memory.
 */
@Service({ autoProvided: false })
export class AccountsStore {
  private readonly http = inject(HttpClient);
  private readonly answer = httpResource<readonly Account[]>(
    () => ({ url: ACCOUNTS, cache: 'no-store', timeout: TIMEOUT_MS }),
    { parse: parseAccounts },
  );

  /** By name; nothing as long as they are not known. */
  readonly accounts = computed(() =>
    this.answer.hasValue()
      ? [...this.answer.value()].sort((one, other) => one.name.localeCompare(other.name))
      : undefined,
  );
  readonly loading = this.answer.isLoading;
  /** They could not be had; true also during the next attempt. */
  readonly missing = linkedSignal<{ loading: boolean; failed: boolean }, boolean>({
    source: () => ({ loading: this.loading(), failed: this.answer.error() !== undefined }),
    computation: ({ loading, failed }, before) => (loading ? before?.value === true : failed),
  });

  loadAgain(): void {
    this.answer.reload();
  }

  create(account: NewAccount): Promise<AccountFailure | undefined> {
    return this.follow(this.post(ACCOUNTS, account), (created) => {
      this.edit((accounts) => [...accounts, created]);
    });
  }

  changeRole({ id }: Account, role: string): Promise<AccountFailure | undefined> {
    return this.change(id, 'role', { role });
  }

  block({ id }: Account): Promise<AccountFailure | undefined> {
    return this.change(id, 'deactivate');
  }

  unblock({ id }: Account): Promise<AccountFailure | undefined> {
    return this.change(id, 'reactivate');
  }

  resetPassword({ id }: Account, password: string): Promise<AccountFailure | undefined> {
    return this.change(id, 'password', { password });
  }

  delete({ id }: Account): Promise<AccountFailure | undefined> {
    const deletion = this.http.delete(addressOf(id), { timeout: TIMEOUT_MS }).pipe(
      map(() => true),
      // Deleted before, by another admin or by an attempt whose answer got lost: the server knows what is left.
      catchError((error: unknown) =>
        error instanceof HttpErrorResponse && error.status === 404
          ? of(false)
          : throwError(() => error),
      ),
    );
    return this.follow(deletion, (isDeleted) => {
      if (isDeleted) {
        this.edit((accounts) => accounts.filter((other) => other.id !== id));
      } else {
        this.loadAgain();
      }
    });
  }

  private change(id: string, what: string, content?: object): Promise<AccountFailure | undefined> {
    return this.follow(this.post(`${addressOf(id)}/${what}`, content), (changed) => {
      this.edit((accounts) => accounts.map((other) => (other.id === id ? changed : other)));
    });
  }

  private post(address: string, content?: object): Observable<Account> {
    return this.http
      .post<unknown>(address, content, { timeout: TIMEOUT_MS })
      .pipe(map(parseAccount));
  }

  private async follow<T>(
    answer: Observable<T>,
    accept: (answer: T) => void,
  ): Promise<AccountFailure | undefined> {
    try {
      accept(await firstValueFrom(answer));
      return undefined;
    } catch (error) {
      return failureOf(error);
    }
  }

  private edit(change: (accounts: readonly Account[]) => readonly Account[]): void {
    this.answer.update((accounts) => accounts && change(accounts));
  }
}

const addressOf = (id: string) => `${ACCOUNTS}/${encodeURIComponent(id)}`;
