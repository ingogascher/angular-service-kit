import {
  type EnvironmentProviders,
  makeEnvironmentProviders,
  Service,
  signal,
} from '@angular/core';

/** Knows whether the server has a newer version of the app than the one that is open. */
@Service()
export class NewVersion {
  readonly available = signal(false).asReadonly();

  /** Loads this address of the app in the new version. */
  open(address: string): void {
    throw new Error(`not implemented: ${address}`);
  }
}

/** Asks the server from the start of the app on. */
export function provideNewVersion(): EnvironmentProviders {
  return makeEnvironmentProviders([]);
}
