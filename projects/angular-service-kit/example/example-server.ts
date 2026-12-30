import {
  HttpErrorResponse,
  HttpHeaders,
  type HttpInterceptorFn,
  type HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { from, type Observable, switchMap, throwError, timer } from 'rxjs';

/** A person as the server answers with it. */
export interface ExampleIdentity {
  readonly user_id: string;
  readonly name: string;
  readonly role: string;
  readonly must_change_password: boolean;
}

export const CARLA: ExampleIdentity = {
  user_id: '5b0f3c52-8f0e-4c43-9f0a-6d1c2b7e4a01',
  name: 'carla',
  role: 'user',
  must_change_password: false,
};
export const DARIO: ExampleIdentity = {
  user_id: '5b0f3c52-8f0e-4c43-9f0a-6d1c2b7e4a02',
  name: 'dario',
  role: 'user',
  must_change_password: false,
};

/** An account as the server answers with it. */
export type ExampleAccount = Omit<ExampleIdentity, 'must_change_password'> & {
  readonly active: boolean;
};

/** An answer that differs from the usual one. */
export interface ExampleAnswer {
  /** 0: no connection. */
  readonly status: number;
  readonly body?: object | string;
  readonly retryAfter?: string;
  /** The answer comes only after this has settled. */
  readonly after?: Promise<void>;
}

export const NO_CONNECTION: ExampleAnswer = { status: 0 };
export const UNAVAILABLE: ExampleAnswer = { status: 503, body: { error: 'unavailable' } };
export const SESSION_OVER: ExampleAnswer = { status: 401, body: { error: 'unauthorized' } };
export const TOO_MANY_ATTEMPTS: ExampleAnswer = {
  status: 429,
  body: { error: 'too_many_attempts' },
  retryAfter: '90',
};
export const PASSWORD_CHANGE_REQUIRED: ExampleAnswer = {
  status: 403,
  body: { error: 'password_change_required' },
};

/** Answers the requests of the example app as a gateway with its auth service does. */
export class ExampleServer {
  /** Who is signed in; remains when the app is opened again. */
  signedIn: ExampleIdentity | undefined;
  /** Answers that differ from the usual one, by method and path. */
  readonly answers = new Map<string, ExampleAnswer>();
  /** Every request that arrived, by method and path. */
  readonly requests: string[] = [];
  /** What the last request to a method and path contained. */
  readonly contents = new Map<string, unknown>();
  accounts: readonly ExampleAccount[] = [];

  readonly interceptor: HttpInterceptorFn = (request) => {
    const route = `${request.method} ${request.url}`;
    this.requests.push(route);
    this.contents.set(route, request.body);
    const answer = this.answers.get(route) ?? this.usualAnswer(route, request);
    return from(answer.after ?? Promise.resolve()).pipe(
      switchMap(() => timer(0)),
      switchMap(() => respond(answer)),
    );
  };

  private usualAnswer(route: string, { body }: HttpRequest<unknown>): ExampleAnswer {
    switch (route) {
      case 'POST /auth/login':
        this.signedIn = [CARLA, DARIO].find(({ name }) =>
          JSON.stringify(body).includes(`"name":"${name}"`),
        );
        return this.identity();
      case 'POST /auth/password':
        this.signedIn &&= { ...this.signedIn, must_change_password: false };
        return this.identity();
      case 'POST /auth/logout':
        this.signedIn = undefined;
        return { status: 204 };
      case 'GET /notes':
        return this.signedIn === undefined
          ? SESSION_OVER
          : { status: 200, body: { notes: `notes of ${this.signedIn.name}` } };
      case 'GET /auth/users':
        return { status: 200, body: { users: this.accounts } };
      case 'POST /auth/users':
        return this.createAccount(body);
      default:
        return route.includes(' /auth/users/') ? this.changeAccount(route, body) : this.identity();
    }
  }

  private createAccount(content: unknown): ExampleAnswer {
    const account = {
      user_id: `new-${String(this.accounts.length)}`,
      name: textIn(content, 'name'),
      role: textIn(content, 'role'),
      active: true,
    };
    this.accounts = [...this.accounts, account];
    return { status: 201, body: account };
  }

  private changeAccount(route: string, content: unknown): ExampleAnswer {
    const [, , , id, change] = route.split('/');
    const account = this.accounts.find(({ user_id }) => user_id === id);
    if (account === undefined) {
      return { status: 404, body: { error: 'not_found' } };
    }
    const others = this.accounts.filter((other) => other !== account);
    if (change === undefined) {
      this.accounts = others;
      return { status: 204 };
    }
    if (change === 'password' && this.signedIn?.user_id === id) {
      this.signedIn = undefined;
    }
    const changed: ExampleAccount = {
      ...account,
      ...(change === 'role' && { role: textIn(content, 'role') }),
      ...(change === 'deactivate' && { active: false }),
      ...(change === 'reactivate' && { active: true }),
    };
    this.accounts = [...others, changed];
    return { status: 200, body: changed };
  }

  private identity(): ExampleAnswer {
    return this.signedIn === undefined ? SESSION_OVER : { status: 200, body: this.signedIn };
  }
}

/** A text in the content of a request; the example app sends no other one. */
export function textIn(content: unknown, field: string): string {
  const { [field]: text }: Partial<Record<string, unknown>> =
    typeof content === 'object' && content !== null ? { ...content } : {};
  return String(text);
}

function respond({
  status,
  body = {},
  retryAfter,
}: ExampleAnswer): Observable<HttpResponse<unknown>> {
  const headers = new HttpHeaders(retryAfter === undefined ? {} : { 'Retry-After': retryAfter });
  return status >= 200 && status < 300
    ? from([new HttpResponse({ status, body, headers })])
    : throwError(() => new HttpErrorResponse({ status, error: body, headers }));
}
