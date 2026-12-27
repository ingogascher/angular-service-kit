import { Service, type Signal } from '@angular/core';
import type { Person } from './person';
import type { PasswordFailure, SignInFailure } from './session-api';

/** Who is signed in, and everything that starts, prolongs or ends it. */
@Service()
export class SessionStore {
  /** The person who is signed in. */
  get person(): Signal<Person | undefined> {
    throw new Error('not implemented');
  }

  /** The app was opened and the server does not say whether somebody is signed in. */
  get unreachable(): Signal<boolean> {
    throw new Error('not implemented');
  }

  /** The server is being asked who is signed in. */
  get checking(): Signal<boolean> {
    throw new Error('not implemented');
  }

  /** Asks the server who is signed in. */
  check(): Promise<void> {
    throw new Error('not implemented');
  }

  /** Signs in and leads to the page that was wanted; answers with the reason when it fails. */
  signIn(_name: string, _password: string): Promise<SignInFailure | undefined> {
    throw new Error('not implemented');
  }

  /** Signs out on this device; answers whether it worked. */
  signOut(): Promise<boolean> {
    throw new Error('not implemented');
  }

  /** Changes the password and leads to the start page; answers with the reason when it fails. */
  changePassword(_current: string, _next: string): Promise<PasswordFailure | undefined> {
    throw new Error('not implemented');
  }
}
