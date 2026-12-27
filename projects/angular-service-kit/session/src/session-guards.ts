import { inject } from '@angular/core';
import {
  type CanActivateFn,
  RedirectCommand,
  Router,
  type RouterStateSnapshot,
} from '@angular/router';
import { SESSION_PATHS, type SessionPaths } from './session-paths';
import { SessionStore } from './session-store';

type Page = keyof SessionPaths;

/** The page a person may see now, whatever they opened. */
async function allowedPage(session: SessionStore): Promise<Page> {
  await session.known;
  const person = session.person();
  if (person === undefined) {
    return 'login';
  }
  return person.mustChangePassword ? 'newPassword' : 'start';
}

/** Lets a page open when it belongs to the allowed one, otherwise leads there. */
function guardFor(page: Page): CanActivateFn {
  return async (_route, { url }: RouterStateSnapshot) => {
    const router = inject(Router);
    const paths = inject(SESSION_PATHS);
    const allowed = await allowedPage(inject(SessionStore));
    return (
      allowed === page ||
      new RedirectCommand(router.parseUrl(paths[allowed]), {
        ...(allowed === 'login' && { state: { address: url } }),
      })
    );
  };
}

/** For every page that needs a person with a password of their own. */
export const signedInGuard: CanActivateFn = guardFor('start');

/** For the login page. */
export const loginGuard: CanActivateFn = guardFor('login');

/** For the page where a person replaces the password somebody else gave them. */
export const newPasswordGuard: CanActivateFn = guardFor('newPassword');
