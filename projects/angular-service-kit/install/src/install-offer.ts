import {
  computed,
  DOCUMENT,
  type EnvironmentProviders,
  inject,
  provideEnvironmentInitializer,
  Service,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { type InstallWay, installWayOf } from './install-way';

const STORAGE_KEY = 'install-prompt';
const CLOSED = 'closed';
const FROM_HOME_SCREEN = '(display-mode: standalone)';

/** The offer of Chrome to install the app; it opens the question once. The types of TypeScript do not know it. */
interface BrowserOffer extends Event {
  prompt(): Promise<unknown>;
}

function isBrowserOffer(event: Event): event is BrowserOffer {
  return 'prompt' in event && typeof event.prompt === 'function';
}

/** Whether this browser can put the app on the home screen, and whether somebody still has to be told. */
@Service()
export class InstallOffer {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly offer = signal<BrowserOffer | undefined>(undefined);
  private readonly closed = signal(this.wasClosed());
  private readonly possibleWay = this.findPossibleWay();

  /** The way to tell about; nothing when there is none, or when it was told and closed before. */
  readonly way = computed<InstallWay | undefined>(() => {
    const isReady = this.possibleWay !== 'android' || this.offer() !== undefined;
    return isReady && !this.closed() ? this.possibleWay : undefined;
  });

  constructor() {
    if (this.window !== null && this.possibleWay === 'android') {
      fromEvent<Event>(this.window, 'beforeinstallprompt')
        .pipe(takeUntilDestroyed())
        .subscribe((event) => {
          if (isBrowserOffer(event) && !this.closed()) {
            event.preventDefault(); // the app tells about it, not the browser
            this.offer.set(event);
          }
        });
    }
  }

  /** Opens the question of the browser and waits for the answer. */
  async install(): Promise<void> {
    await this.offer()?.prompt();
  }

  /** Never tells about it again in this browser. */
  close(): void {
    this.closed.set(true);
    try {
      this.window?.localStorage.setItem(STORAGE_KEY, CLOSED);
    } catch {
      // The browser forbids or has no room for storage: closed until the page is left.
    }
  }

  private findPossibleWay(): InstallWay | undefined {
    return this.window === null || this.window.matchMedia(FROM_HOME_SCREEN).matches
      ? undefined
      : installWayOf(this.window.navigator.userAgent);
  }

  private wasClosed(): boolean {
    try {
      return this.window?.localStorage.getItem(STORAGE_KEY) === CLOSED;
    } catch {
      return false; // the browser forbids storage: nothing is remembered
    }
  }
}

/** Listens from the start of the app: the browser may offer the installation while the login is still open. */
export function provideInstallOffer(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    inject(InstallOffer);
  });
}
