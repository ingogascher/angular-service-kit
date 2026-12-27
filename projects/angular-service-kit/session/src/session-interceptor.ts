import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { DOCUMENT, inject } from '@angular/core';
import { tap } from 'rxjs';
import { OWN_REQUEST, textOf } from './session-api';
import { SessionStore } from './session-store';

/** The only refusal with a meaning of its own: any other 403 is left to the part of the app that asked. */
const isPasswordLock = ({ status, error }: HttpErrorResponse) =>
  status === 403 && textOf(error, 'error') === 'password_change_required';

/** Notices in the answers to requests for data that the session has ended or the password must be changed. */
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const { baseURI, location } = inject(DOCUMENT);
  if (
    request.context.get(OWN_REQUEST) ||
    new URL(request.url, baseURI).origin !== location.origin
  ) {
    return next(request);
  }
  const session = inject(SessionStore);
  const { visit } = session;
  return next(request).pipe(
    tap({
      error: (error: unknown) => {
        if (
          !(error instanceof HttpErrorResponse) ||
          session.person() === undefined ||
          session.visit !== visit
        ) {
          return;
        }
        if (error.status === 401) {
          void session.end();
        } else if (isPasswordLock(error)) {
          void session.renew();
        }
      },
    }),
  );
};
