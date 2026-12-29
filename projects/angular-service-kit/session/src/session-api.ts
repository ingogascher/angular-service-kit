import {
  HttpClient,
  HttpContext,
  HttpContextToken,
  HttpErrorResponse,
  type HttpResponse,
} from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { parsePerson, type Person } from './person';

const TIMEOUT_MS = 10_000;
const PASSWORD_RULES = ['too_short', 'too_long', 'equals_name', 'equals_current'] as const;

/** The rule a new password breaks. */
export type PasswordRule = (typeof PASSWORD_RULES)[number];

/** Why nobody was signed in. */
export type SignInFailure =
  /** Name or password is wrong. */
  | { readonly kind: 'rejected' }
  /** Too many attempts; the next one is possible after this time. */
  | { readonly kind: 'wait'; readonly seconds: number }
  /** The server cannot be reached or does not answer as agreed. */
  | { readonly kind: 'failed' };

/** Why the password is still the old one; `rejected` means that the current password is wrong. */
export type PasswordFailure =
  SignInFailure | { readonly kind: 'rule'; readonly rule: PasswordRule };

/** The server names the person who is signed in. */
export interface SignedIn {
  readonly kind: 'signed-in';
  readonly person: Person;
}

/** Marks the requests of the session itself: their answers are read here, not by the interceptor. */
export const OWN_REQUEST = new HttpContextToken(() => false);

/** The code in the answer to a request that failed, nothing when it is missing. */
export function textOf(content: unknown, field: 'error' | 'reason'): string | undefined {
  if (typeof content !== 'object' || content === null) {
    return undefined;
  }
  const { [field]: text }: Partial<Record<string, unknown>> = { ...content };
  return typeof text === 'string' ? text : undefined;
}

type Answer = HttpResponse<unknown> | HttpErrorResponse;

const contentOf = (answer: Answer): unknown =>
  answer instanceof HttpErrorResponse ? answer.error : answer.body;

/** What an answer means, by its status alone. */
function read(answer: Answer): SignedIn | SignInFailure {
  switch (answer.status) {
    case 200: {
      const person = parsePerson(contentOf(answer));
      return person === undefined ? { kind: 'failed' } : { kind: 'signed-in', person };
    }
    case 401:
      return { kind: 'rejected' };
    case 429: {
      const seconds = Number(answer.headers.get('Retry-After'));
      return seconds > 0 ? { kind: 'wait', seconds } : { kind: 'failed' };
    }
    default:
      return { kind: 'failed' };
  }
}

/** The requests of the session. The token stays in a cookie no script can read; the browser sends it by itself. */
@Service()
export class SessionApi {
  private readonly http = inject(HttpClient);

  async askWhoIsSignedIn(): Promise<SignedIn | SignInFailure> {
    return read(await this.send('GET', 'me'));
  }

  async signIn(name: string, password: string): Promise<SignedIn | SignInFailure> {
    return read(await this.send('POST', 'login', { name, password }));
  }

  async renew(): Promise<SignedIn | SignInFailure> {
    return read(await this.send('POST', 'refresh'));
  }

  async signOut(): Promise<boolean> {
    const { status } = await this.send('POST', 'logout');
    return status === 204;
  }

  /** `over`: the session has ended, whatever the passwords are. */
  async changePassword(
    current: string,
    next: string,
  ): Promise<SignedIn | PasswordFailure | { readonly kind: 'over' }> {
    const answer = await this.send('POST', 'password', {
      current_password: current,
      new_password: next,
    });
    const content = contentOf(answer);
    if (answer.status === 401 && textOf(content, 'error') !== 'invalid_credentials') {
      return { kind: 'over' };
    }
    const rule = PASSWORD_RULES.find((known) => known === textOf(content, 'reason'));
    return answer.status === 422 && rule !== undefined ? { kind: 'rule', rule } : read(answer);
  }

  private async send(method: 'GET' | 'POST', route: string, body?: object): Promise<Answer> {
    const request = this.http.request<unknown>(method, `/auth/${route}`, {
      body,
      cache: 'no-store',
      context: new HttpContext().set(OWN_REQUEST, true),
      observe: 'response',
      timeout: TIMEOUT_MS,
    });
    try {
      return await firstValueFrom(request);
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        return error;
      }
      throw error;
    }
  }
}
