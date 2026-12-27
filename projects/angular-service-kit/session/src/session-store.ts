import { Location } from '@angular/common';
import { computed, DestroyRef, DOCUMENT, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { isSamePerson, type Person } from './person';
import { type PasswordFailure, SessionApi, type SignInFailure } from './session-api';
import { OPEN_ANEW, SESSION_PATHS } from './session-paths';

type SessionState =
  | { readonly status: 'unknown' | 'unreachable' }
  | { readonly status: 'signed-out'; readonly ended: boolean }
  | { readonly status: 'signed-in'; readonly person: Person };

/** What the history of the browser keeps with the login: where to go afterwards, and for whom. */
interface WantedPage {
  readonly address: string;
  /** Whose page it was; nobody's when it was opened without a session. */
  readonly personId?: string;
}

function isWantedPage(value: unknown): value is WantedPage {
  return (
    typeof value === 'object' &&
    value !== null &&
    'address' in value &&
    typeof value.address === 'string'
  );
}

/** Who is signed in, and everything that starts, prolongs or ends it. */
@Service()
export class SessionStore {
  private readonly api = inject(SessionApi);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly paths = inject(SESSION_PATHS);
  private readonly openAnew = inject(OPEN_ANEW);

  private readonly state = signal<SessionState>({ status: 'unknown' });
  private readonly asking = signal(false);
  private reportKnown: () => void = () => undefined;
  private renewing: Promise<void> | undefined;
  /** Whose data the memory of the page may hold, also after they have left. */
  private lastPersonId: string | undefined;

  /** Settles once it is known whether somebody is signed in; an unreachable server is waited out. */
  readonly known = new Promise<void>((resolve) => {
    this.reportKnown = resolve;
  });

  /** The person who is signed in. */
  readonly person = computed(
    () => {
      const state = this.state();
      return state.status === 'signed-in' ? state.person : undefined;
    },
    { equal: isSamePerson },
  );

  /** The app was opened and the server does not say whether somebody is signed in. */
  readonly unreachable = computed(() => this.state().status === 'unreachable');

  /** The session ended while the app was open. */
  readonly ended = computed(() => {
    const state = this.state();
    return state.status === 'signed-out' && state.ended;
  });

  /** The server is being asked who is signed in. */
  readonly checking = this.asking.asReadonly();

  constructor() {
    this.checkOnReturn();
    void this.check();
  }

  /** Asks the server who is signed in. */
  async check(): Promise<void> {
    const before = this.state();
    this.asking.set(true);
    const answer = await this.api.askWhoIsSignedIn();
    this.asking.set(false);
    if (this.state() !== before) {
      return; // somebody signed in or out in the meantime, which is newer than this answer
    }
    if (answer.kind === 'signed-in') {
      await this.update(answer.person);
    } else if (before.status === 'signed-in') {
      await (answer.kind === 'rejected' ? this.end() : undefined);
    } else if (answer.kind === 'rejected') {
      this.leave({ ended: false });
    } else {
      this.state.set({ status: 'unreachable' });
    }
  }

  /** Signs in and leads to the page that was wanted; answers with the reason when it fails. */
  async signIn(name: string, password: string): Promise<SignInFailure | undefined> {
    const answer = await this.api.signIn(name, password);
    if (answer.kind !== 'signed-in') {
      return answer;
    }
    const { person } = answer;
    if (this.accept(person)) {
      await this.router.navigateByUrl(this.wantedAddress(person), { replaceUrl: true });
    }
    return undefined;
  }

  /** Signs out on this device; answers whether it worked. */
  async signOut(): Promise<boolean> {
    const done = await this.api.signOut();
    if (done) {
      this.leave({ ended: false });
      await this.router.navigateByUrl(this.paths.login, { replaceUrl: true });
    }
    return done;
  }

  /** Changes the password and leads to the start page; answers with the reason when it fails. */
  async changePassword(current: string, next: string): Promise<PasswordFailure | undefined> {
    const change = await this.api.changePassword(current, next);
    if (change.kind === 'over') {
      await this.end();
      return undefined;
    }
    if (change.kind !== 'signed-in') {
      return change;
    }
    // Only a new token lifts the lock. Without one the new password is the way in.
    const renewed = await this.api.renew();
    if (renewed.kind !== 'signed-in') {
      await this.end();
    } else if (this.accept(renewed.person)) {
      await this.router.navigateByUrl(this.paths.start, { replaceUrl: true });
    }
    return undefined;
  }

  /** The server no longer accepts the session: the login appears and leads back to this page afterwards. */
  async end(): Promise<void> {
    const wantedPage: WantedPage = {
      address: this.router.url,
      ...(this.lastPersonId !== undefined && { personId: this.lastPersonId }),
    };
    this.leave({ ended: true });
    await this.router.navigateByUrl(this.paths.login, { replaceUrl: true, state: wantedPage });
  }

  /**
   * The server refuses data until the password is changed. The token may only be older than the change, so it is
   * renewed first; refusals that arrive meanwhile wait for the same answer.
   */
  renew(): Promise<void> {
    this.renewing ??= this.renewOnce().finally(() => {
      this.renewing = undefined;
    });
    return this.renewing;
  }

  private async renewOnce(): Promise<void> {
    const before = this.state();
    const answer = await this.api.renew();
    if (this.state() !== before) {
      return;
    }
    if (answer.kind === 'signed-in') {
      await this.update(answer.person);
    } else if (answer.kind === 'rejected') {
      await this.end();
    }
  }

  /** Takes over what the server says about the person while the app is open. */
  private async update(person: Person): Promise<void> {
    const wasOpen = this.person() !== undefined;
    if (this.accept(person) && wasOpen && person.mustChangePassword) {
      await this.router.navigateByUrl(this.paths.newPassword, { replaceUrl: true });
    }
  }

  /** Whether the app goes on with this person; for somebody else than the last one it is loaded anew. */
  private accept(person: Person): boolean {
    if (this.lastPersonId !== undefined && this.lastPersonId !== person.id) {
      this.openAnew(this.location.prepareExternalUrl(this.paths.start));
      return false;
    }
    this.lastPersonId = person.id;
    this.state.set({ status: 'signed-in', person });
    this.reportKnown();
    return true;
  }

  private leave({ ended }: { readonly ended: boolean }): void {
    this.state.set({ status: 'signed-out', ended });
    this.reportKnown();
  }

  /** The page this person wanted before the login; the page of somebody else is none of their business. */
  private wantedAddress(person: Person): string {
    const wanted = this.location.getState();
    return isWantedPage(wanted) && (wanted.personId ?? person.id) === person.id
      ? wanted.address
      : this.paths.start;
  }

  private checkOnReturn(): void {
    const document = inject(DOCUMENT);
    const check = () => {
      if (document.visibilityState === 'visible' && this.person() !== undefined) {
        void this.check();
      }
    };
    document.addEventListener('visibilitychange', check);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', check);
    });
  }
}
