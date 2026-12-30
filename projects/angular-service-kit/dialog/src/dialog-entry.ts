import { DOCUMENT, Location } from '@angular/common';
import { inject, Service } from '@angular/core';

/** Marks the entry, as long as no other page has taken its place. */
const DIALOG = 'kitDialog';

/** The entry of the open dialog in the browser history: going back closes the dialog, not the page below it. */
@Service()
export class DialogEntry {
  private readonly location = inject(Location);
  private readonly window = inject(DOCUMENT).defaultView;

  private leaving: Promise<void> = Promise.resolve();

  /** Settles when nothing is left to tidy up. A dialog opened before would be closed by going back. */
  get tidied(): Promise<void> {
    return this.leaving;
  }

  add(): void {
    if (this.isCurrent()) {
      return;
    }
    this.location.go(this.location.path(true), '', { [DIALOG]: true });
    this.window?.sessionStorage.setItem(DIALOG, this.place());
  }

  /**
   * After the dialog was closed, by going back or in another way. Then `afterwards`, when the browser has put the page back
   * to where it was scrolled: a focus set before would be scrolled out of sight.
   */
  remove(afterwards: () => void): void {
    if (!this.isCurrent()) {
      afterwards();
      return;
    }
    this.leave(() => {
      requestAnimationFrame(afterwards);
    });
  }

  /**
   * Takes away the entry where the page below the dialog starts in its place: loaded anew, or after the login at the end of
   * a session. Another page there, such as the start page, stays.
   */
  tidyUp(): void {
    const left = this.window?.sessionStorage.getItem(DIALOG);
    if (this.isCurrent() || (this.key() !== '' && left === this.place())) {
      this.leave();
    }
    this.window?.sessionStorage.removeItem(DIALOG);
  }

  private leave(afterwards: () => void = () => undefined): void {
    this.leaving = new Promise((resolve) => {
      const arrival = this.location.subscribe(() => {
        arrival.unsubscribe();
        afterwards();
        resolve();
      });
    });
    this.location.back();
  }

  private isCurrent(): boolean {
    const state: unknown = this.location.getState();
    return typeof state === 'object' && state !== null && DIALOG in state;
  }

  /** The place in the history and what is shown there. */
  private place(): string {
    return `${this.key()} ${this.location.path(true)}`;
  }

  /** Names the place in the history, also after another page has replaced what is there. Older browsers do not know it. */
  private key(): string {
    const { window } = this;
    return window !== null && 'navigation' in window
      ? (window.navigation.currentEntry?.key ?? '')
      : '';
  }
}
