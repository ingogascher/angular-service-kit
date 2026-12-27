import type { CanActivateFn } from '@angular/router';

/** For every page that needs a person with a password of their own. */
export const signedInGuard: CanActivateFn = () => {
  throw new Error('not implemented');
};

/** For the login page. */
export const loginGuard: CanActivateFn = () => {
  throw new Error('not implemented');
};

/** For the page where a person replaces the password somebody else gave them. */
export const newPasswordGuard: CanActivateFn = () => {
  throw new Error('not implemented');
};
