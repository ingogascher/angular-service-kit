// The devices and browsers of the tests, as they name themselves.
import { vi } from 'vitest';

export const USER_AGENTS = {
  iphoneSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.108 Mobile/15E148 Safari/604.1',
  androidChrome:
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  androidSamsung:
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36',
  windowsChrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
};

/** Makes the browser of the test name itself as another one, until `vi.restoreAllMocks`. */
export function useBrowser(userAgent: string): void {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
}

/** Opens the app as from the home screen. */
export function openFromHomeScreen(): void {
  const matchMedia = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    matchMedia(query.includes('display-mode: standalone') ? 'all' : query),
  );
}

/** The offer of the browser to install the app; its question stays open until it is answered. */
export class BrowserOffer extends Event {
  /** How often the question was opened. */
  questions = 0;
  private settle: (outcome: { outcome: string }) => void = () => undefined;

  constructor() {
    super('beforeinstallprompt', { cancelable: true });
  }

  readonly prompt = (): Promise<{ outcome: string }> => {
    this.questions += 1;
    return new Promise((resolve) => {
      this.settle = resolve;
    });
  };

  answer(outcome: 'accepted' | 'dismissed'): void {
    this.settle({ outcome });
  }
}

/** The browser offers the installation now. */
export function offerInstallation(): BrowserOffer {
  const offer = new BrowserOffer();
  window.dispatchEvent(offer);
  return offer;
}
