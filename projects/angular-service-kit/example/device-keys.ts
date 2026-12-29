import { cdp } from 'vitest/browser';

/** Without the code of the key the browser does nothing with it on its own. */
const CODES = { Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };

/** A key of the device, wherever the focus is. */
export async function press(key: keyof typeof CODES): Promise<void> {
  for (const type of ['rawKeyDown', 'keyUp'] as const) {
    await cdp().send('Input.dispatchKeyEvent', {
      type,
      key,
      code: key,
      windowsVirtualKeyCode: CODES[key],
    });
  }
}
