import {
  DOCUMENT,
  type EnvironmentProviders,
  inject,
  InjectionToken,
  makeEnvironmentProviders,
} from '@angular/core';

/** The pages the session leads to. */
export interface SessionPaths {
  /** Where a person arrives who wanted no page in particular. */
  readonly start: string;
  readonly login: string;
  readonly newPassword: string;
}

const USUAL_PATHS: SessionPaths = { start: '/', login: '/login', newPassword: '/new-password' };

export const SESSION_PATHS = new InjectionToken<SessionPaths>('SESSION_PATHS', {
  factory: () => USUAL_PATHS,
});

/** Loads an address of the app from scratch, so that nothing is left in the memory of the page; replaceable for tests. */
export const OPEN_ANEW = new InjectionToken<(address: string) => void>('OPEN_ANEW', {
  factory: () => {
    const { location } = inject(DOCUMENT);
    return (address) => {
      location.replace(address);
    };
  },
});

/** Names the pages of an app that have another address than `/`, `/login` and `/new-password`. */
export function provideSession(paths: Partial<SessionPaths>): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: SESSION_PATHS, useValue: { ...USUAL_PATHS, ...paths } },
  ]);
}
