import { computed, DestroyRef, DOCUMENT, effect, inject, Service, signal } from '@angular/core';

/** The appearances a page can have. */
export type Appearance = 'light' | 'dark';

/** What the user can choose; `device` follows the setting of the device. */
export type AppearanceChoice = Appearance | 'device';

const STORAGE_KEY = 'appearance';
const DARK_DEVICE = '(prefers-color-scheme: dark)';
const COLOR_SCHEMES: Readonly<Record<AppearanceChoice, string>> = {
  light: 'light',
  dark: 'dark',
  device: 'light dark',
};

/** Whether a value from outside (storage, an event) is one of the choices. */
export function isAppearanceChoice(value: unknown): value is AppearanceChoice {
  return typeof value === 'string' && Object.hasOwn(COLOR_SCHEMES, value);
}

/** The appearance of the page: what is chosen on this device and what is shown because of it. */
@Service()
export class AppearanceStore {
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView;
  private readonly deviceIsDark = this.watchDevice();
  private readonly chosen = signal<AppearanceChoice>(this.readChoice());

  /** The choice of the user, `device` as long as nothing is chosen. */
  readonly choice = this.chosen.asReadonly();

  /** The appearance shown right now, for everything that has a light and a dark variant. */
  readonly appearance = computed<Appearance>(() => {
    const choice = this.chosen();
    if (choice !== 'device') {
      return choice;
    }
    return this.deviceIsDark() ? 'dark' : 'light';
  });

  constructor() {
    effect(() => {
      this.document.documentElement.style.colorScheme = COLOR_SCHEMES[this.chosen()];
      this.appearance(); // the device may have changed
      this.colorFrameOfDevice();
    });
  }

  /** Shows the page as chosen from now on and remembers it on this device. */
  choose(choice: AppearanceChoice): void {
    this.chosen.set(choice);
    try {
      this.window?.localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // The browser forbids or has no room for storage: the choice holds until the page is left.
    }
  }

  /** Android paints the bar with clock and battery in this colour, and the signs in it so that they can be read. */
  private colorFrameOfDevice(): void {
    const color = this.window?.getComputedStyle(this.document.body).backgroundColor;
    this.document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color ?? '');
  }

  private readChoice(): AppearanceChoice {
    try {
      const stored = this.window?.localStorage.getItem(STORAGE_KEY);
      return isAppearanceChoice(stored) ? stored : 'device';
    } catch {
      // The browser forbids storage: nothing is remembered.
      return 'device';
    }
  }

  private watchDevice() {
    const query = this.window?.matchMedia(DARK_DEVICE);
    const isDark = signal(query?.matches ?? false);
    const update = (event: MediaQueryListEvent) => {
      isDark.set(event.matches);
    };
    query?.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => {
      query?.removeEventListener('change', update);
    });
    return isDark.asReadonly();
  }
}
