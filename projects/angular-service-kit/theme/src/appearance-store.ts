import { Service, type Signal } from '@angular/core';

/** The appearances a page can have. */
export type Appearance = 'light' | 'dark';

/** What the user can choose; `device` follows the setting of the device. */
export type AppearanceChoice = Appearance | 'device';

/** Whether a value from outside (storage, an event) is one of the choices. */
export function isAppearanceChoice(value: unknown): value is AppearanceChoice {
  throw new Error(`not implemented: ${String(value)}`);
}

/** The appearance of the page: what is chosen on this device and what is shown because of it. */
@Service()
export class AppearanceStore {
  readonly choice: Signal<AppearanceChoice>;
  readonly appearance: Signal<Appearance>;

  constructor() {
    throw new Error('not implemented');
  }

  /** Shows the page as chosen from now on and remembers it on this device. */
  choose(choice: AppearanceChoice): void {
    throw new Error(`not implemented: ${choice}`);
  }
}
