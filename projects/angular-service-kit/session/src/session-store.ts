import { Location } from '@angular/common';
import { computed, DestroyRef, DOCUMENT, inject, Service, signal } from '@angular/core';
import { isActive, type NavigationBehaviorOptions, Router } from '@angular/router';
import { OtherWindows } from './other-windows';
import { isSamePerson, type Person } from './person';
import { type PasswordFailure, SessionApi, type SignedIn, type SignInFailure } from './session-api';
import { OPEN_ANEW, SESSION_PATHS } from './session-paths';

type SessionState =
  | { readonly status: 'unknown' }
  /** With the person as last known when their page is open. */
  | { readonly status: 'unreachable'; readonly person: Person | undefined }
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

/** Starts the work unless it is already running; whoever asks meanwhile gets the same result. */
function shareWhileRunning<T>(work: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | undefined;
  return () => {
    running ??= work().finally(() => {
      running = undefined;
    });
    return running;
  };
}

/** Who is signed in, and everything that starts, prolongs or ends it. */
@Service()
export class SessionStore {
  private readonly api = inject(SessionApi);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly paths = inject(SESSION_PATHS);
  private readonly openAnew = inject(OPEN_ANEW);
  private readonly otherWindows = inject(OtherWindows);

  private readonly state = signal<SessionState>({ status: 'unknown' });
  private readonly asking = signal(false);
  private reportKnown: () => void = () => undefined;
  /** Whose data the memory of the page may hold, also after they have left. */
  private lastPersonId: string | undefined;

  private currentVisit = 0;

  /**
   * Counts how often somebody came, left or got another password. An answer to a request from an earlier visit says
   * nothing about the present one.
   */
  get visit(): number {
    return this.currentVisit;
  }

  /** Settles once it is known whether somebody is signed in; an unreachable server is waited out. */
  readonly known = new Promise<void>((resolve) => {
    this.reportKnown = resolve;
  });

  /** The person who is signed in. */
  readonly person = computed(
    () => {
      const state = this.state();
      return 'person' in state ? state.person : undefined;
    },
    { equal: isSamePerson },
  );

  /** The server does not say who is signed in, and the app cannot go on without knowing: `check` tries again. */
  readonly unreachable = computed(() => this.state().status === 'unreachable');

  /** The session ended while the app was open. */
  readonly ended = computed(() => {
    const state = this.state();
    return state.status === 'signed-out' && state.ended;
  });

  /** The server is being asked who is signed in. */
  readonly checking = this.asking.asReadonly();

  /** Asks the server who is signed in. */
  readonly check = shareWhileRunning(async () => {
    this.asking.set(true);
    await this.follow(() => this.askWhoIsSignedIn());
    this.asking.set(false);
  });

  private readonly askForNewToken = shareWhileRunning(() => this.api.renew());

  constructor() {
    this.checkOnReturn();
    this.followSignOut();
    void this.check();
  }

  /** Signs in and leads to the page that was wanted; answers with the reason when it fails. */
  async signIn(name: string, password: string): Promise<SignInFailure | undefined> {
    const answer = await this.api.signIn(name, password);
    if (answer.kind !== 'signed-in') {
      return answer;
    }
    const { person } = answer;
    if (this.accept(person)) {
      await this.show(this.wantedAddress(person), { replaceUrl: true });
    }
    return undefined;
  }

  /** Signs out on this device; answers whether it worked. */
  async signOut(): Promise<boolean> {
    const done = await this.api.signOut();
    if (done) {
      this.otherWindows.tellSignedOut();
      await this.leaveOnPurpose();
    }
    return done;
  }

  /** Changes the password; a start password was in the way of the start page, which follows. Answers with the reason when it fails. */
  async changePassword(current: string, next: string): Promise<PasswordFailure | undefined> {
    const wasLocked = this.person()?.mustChangePassword === true;
    const change = await this.api.changePassword(current, next);
    if (change.kind === 'over') {
      await this.end();
      return undefined;
    }
    if (change.kind !== 'signed-in') {
      return change;
    }
    this.currentVisit += 1;
    // Only a new token lifts the lock, and one that was asked for before the change does not.
    const renewed = await this.api.renew();
    if (renewed.kind === 'signed-in') {
      if (this.accept(renewed.person) && wasLocked) {
        await this.show(this.paths.start, { replaceUrl: true });
      }
    } else if (renewed.kind === 'rejected') {
      await this.end();
    } else {
      this.state.set({ status: 'unreachable', person: this.person() });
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
    await this.show(this.paths.login, { replaceUrl: true, state: wantedPage });
  }

  /** The server refuses data until the password is changed. The token may only be older than the change, so it is renewed. */
  renew(): Promise<void> {
    return this.follow(this.askForNewToken);
  }

  /** The lock comes from the token, which may be older than the change of the password; only a new one is sure. */
  private async askWhoIsSignedIn(): Promise<SignedIn | SignInFailure> {
    const answer = await this.api.askWhoIsSignedIn();
    return answer.kind === 'signed-in' && answer.person.mustChangePassword
      ? this.askForNewToken()
      : answer;
  }

  /** Asks the server and follows its answer, unless the visit has changed in the meantime. */
  private async follow(ask: () => Promise<SignedIn | SignInFailure>): Promise<void> {
    const { visit } = this;
    const answer = await ask();
    if (visit !== this.visit) {
      return;
    }
    if (answer.kind === 'signed-in') {
      await this.goOnWith(answer.person);
    } else if (answer.kind === 'rejected') {
      await this.goOnWithNobody();
    } else if (this.state().status === 'unknown') {
      this.state.set({ status: 'unreachable', person: undefined });
    }
  }

  private async goOnWith(person: Person): Promise<void> {
    const wasSignedOut = this.state().status === 'signed-out';
    const before = this.person();
    if (!this.accept(person)) {
      return;
    }
    if (wasSignedOut) {
      // Any other page is open to everybody and may hold what somebody is typing.
      if (this.showsLogin()) {
        await this.show(this.wantedAddress(person), { replaceUrl: true });
      }
    } else if (before !== undefined && before.mustChangePassword !== person.mustChangePassword) {
      const { newPassword, start } = this.paths;
      await this.show(person.mustChangePassword ? newPassword : start, {
        replaceUrl: true,
      });
    }
  }

  private async goOnWithNobody(): Promise<void> {
    if (this.person() !== undefined) {
      await this.end();
    } else if (this.state().status !== 'signed-out') {
      this.leave({ ended: false });
    }
  }

  /** Whether the app goes on with this person; for somebody else than the last one it is loaded anew. */
  private accept(person: Person): boolean {
    if (this.lastPersonId !== undefined && this.lastPersonId !== person.id) {
      this.openAnew(this.location.prepareExternalUrl(this.paths.start));
      return false;
    }
    if (this.person() === undefined) {
      this.currentVisit += 1;
    }
    this.lastPersonId = person.id;
    this.state.set({ status: 'signed-in', person });
    this.reportKnown();
    return true;
  }

  /**
   * Somebody signed out here or in another window: the login appears without a hint. It may be there already, with the
   * page wanted before in its history entry: only the navigation anew forgets that one.
   */
  private async leaveOnPurpose(): Promise<void> {
    this.leave({ ended: false });
    await this.show(this.paths.login, {
      replaceUrl: true,
      onSameUrlNavigation: 'reload',
    });
  }

  /** Goes to a page. If its code cannot be loaded, as after an update of the app, the app is loaded anew there. */
  private async show(address: string, extras: NavigationBehaviorOptions): Promise<void> {
    try {
      await this.router.navigateByUrl(address, extras);
    } catch {
      this.openAnew(this.location.prepareExternalUrl(address));
    }
  }

  private leave({ ended }: { readonly ended: boolean }): void {
    this.currentVisit += 1;
    this.state.set({ status: 'signed-out', ended });
    this.reportKnown();
  }

  private showsLogin(): boolean {
    return isActive(this.paths.login, this.router, { paths: 'exact', queryParams: 'ignored' })();
  }

  /** The page this person wanted before the login; the page of somebody else is none of their business. */
  private wantedAddress(person: Person): string {
    const wanted = this.location.getState();
    return isWantedPage(wanted) && (wanted.personId ?? person.id) === person.id
      ? wanted.address
      : this.paths.start;
  }

  /**
   * Nobody has to return to this window first: nothing of the person stays visible. If the server was faster to say
   * that the session is over, the hint goes away again.
   */
  private followSignOut(): void {
    this.otherWindows.onSignedOut(() => {
      if (this.person() !== undefined || this.ended()) {
        void this.leaveOnPurpose();
      }
    });
  }

  /** In another window somebody may have signed in or out; with two visible ones only the focus tells of a return. */
  private checkOnReturn(): void {
    const document = inject(DOCUMENT);
    const window = document.defaultView;
    const check = () => {
      const { status } = this.state();
      if (
        document.visibilityState === 'visible' &&
        (status === 'signed-in' || status === 'signed-out')
      ) {
        void this.check();
      }
    };
    document.addEventListener('visibilitychange', check);
    window?.addEventListener('focus', check);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', check);
      window?.removeEventListener('focus', check);
    });
  }
}
