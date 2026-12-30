import { HttpClient } from '@angular/common/http';
import {
  DOCUMENT,
  type EnvironmentProviders,
  inject,
  InjectionToken,
  provideEnvironmentInitializer,
  Service,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  catchError,
  EMPTY,
  exhaustMap,
  filter,
  fromEvent,
  interval,
  merge,
  type Observable,
} from 'rxjs';

const ASK_EVERY_MS = 15 * 60_000;
/** A device lets the timers of an app sleep in the background, so the app looks at the clock more often. */
const LOOK_AT_CLOCK_MS = 60_000;
const ANSWER_WITHIN_MS = 10_000;
/** The page of the app names its files after their content: another version has another name. */
const PAGE = 'index.html';

/**
 * Loads the open page from scratch. Unlike `OPEN_ANEW` it keeps the entry in the browser history with all that the app has
 * noted there, such as the place in a text. Replaceable for tests.
 */
export const RELOAD = new InjectionToken<() => void>('RELOAD', {
  factory: () => {
    const { location } = inject(DOCUMENT);
    return () => {
      location.reload();
    };
  },
});

/** The files a page of the app starts with. */
function startFilesOf(page: Document): string[] {
  return [
    ...[...page.querySelectorAll('script[src]')].map((script) => script.getAttribute('src')),
    ...[...page.querySelectorAll('link[rel="stylesheet"]')].map((style) =>
      style.getAttribute('href'),
    ),
  ].filter((address) => address !== null);
}

/** Knows whether the server has a newer version of the app than the one that is open. */
@Service()
export class NewVersion {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly reload = inject(RELOAD);
  private readonly found = signal(false);
  private lastAsked = Date.now();

  readonly available = this.found.asReadonly();

  constructor() {
    merge(interval(LOOK_AT_CLOCK_MS), fromEvent(this.document, 'visibilitychange'))
      .pipe(
        filter(() => this.isDue()),
        exhaustMap(() => this.ask()),
        takeUntilDestroyed(),
      )
      .subscribe((page) => {
        this.found.set(this.isOther(page));
      });
    this.followReturn();
  }

  /** Loads this address of the app in the new version. */
  open(address: string): void {
    this.document.location.assign(address);
  }

  private isDue(): boolean {
    return (
      !this.found() &&
      this.document.visibilityState === 'visible' &&
      Date.now() - this.lastAsked >= ASK_EVERY_MS
    );
  }

  /** What goes wrong is not worth a word: the next question comes as planned. */
  private ask(): Observable<string> {
    this.lastAsked = Date.now();
    return this.http
      .get(PAGE, { responseType: 'text', cache: 'no-store', timeout: ANSWER_WITHIN_MS })
      .pipe(catchError(() => EMPTY));
  }

  private isOther(page: string): boolean {
    const open = new Set(startFilesOf(this.document));
    return startFilesOf(new DOMParser().parseFromString(page, 'text/html')).some(
      (address) => !open.has(address),
    );
  }

  /** Going back may bring the page back as it was left for the new version, which must not go on in the old one. */
  private followReturn(): void {
    const { defaultView } = this.document;
    if (defaultView !== null) {
      fromEvent<PageTransitionEvent>(defaultView, 'pageshow')
        .pipe(
          filter(({ persisted }) => persisted && this.found()),
          takeUntilDestroyed(),
        )
        .subscribe(() => {
          this.reload();
        });
    }
  }
}

/** Asks the server from the start of the app on. */
export function provideNewVersion(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    inject(NewVersion);
  });
}
