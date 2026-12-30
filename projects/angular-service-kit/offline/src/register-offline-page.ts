const WORKER = 'offline-worker.js';

/** What the page for an unreachable server must not stand in for. */
export interface OfflinePageSettings {
  /** Addresses that are no pages of the app, with everything below them, such as `/api`. */
  readonly notPages: readonly string[];
}

/**
 * Keeps `/offline/index.html` of the app on the device and shows it whenever a page of the app cannot be loaded. Without HTTPS the
 * browser does not know service workers; then its own error page stays.
 */
export function registerOfflinePage({ notPages }: OfflinePageSettings): void {
  if (!('serviceWorker' in navigator)) {
    return;
  }
  const settings = new URLSearchParams(notPages.map((address) => ['not', address]));
  navigator.serviceWorker.register(`${WORKER}?${settings.toString()}`).catch((error: unknown) => {
    console.error(error);
  });
}
