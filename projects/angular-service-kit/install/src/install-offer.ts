import {
  type EnvironmentProviders,
  makeEnvironmentProviders,
  Service,
  signal,
} from '@angular/core';

/** How the app gets to the home screen here: by hand on an iPhone, by a question of the browser on Android. */
export type InstallWay = 'iphone' | 'android';

/** Whether this browser can put the app on the home screen, and whether somebody still has to be told. */
@Service()
export class InstallOffer {
  /** The way to tell about; nothing when there is none, or when it was told and closed before. */
  readonly way = signal<InstallWay | undefined>(undefined).asReadonly();

  /** Opens the question of the browser and waits for the answer. */
  install(): Promise<void> {
    throw new Error('not implemented');
  }

  /** Never tells about it again in this browser. */
  close(): void {
    throw new Error('not implemented');
  }
}

/** Listens from the start of the app: the browser may offer the installation while the login is still open. */
export function provideInstallOffer(): EnvironmentProviders {
  return makeEnvironmentProviders([]);
}
