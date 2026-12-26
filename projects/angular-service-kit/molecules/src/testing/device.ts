import { cdp } from 'vitest/browser';
import { vi } from 'vitest';
import type { Appearance } from 'angular-service-kit/theme';

/** Sets the appearance of the device through the browser and waits until the page has been told. */
export async function setDevice(appearance: Appearance): Promise<void> {
  await cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: appearance }],
  });
  await vi.waitUntil(() => matchMedia(`(prefers-color-scheme: ${appearance})`).matches);
}

/** The appearance the browser really paints, whatever led to it. */
export function shownAppearance(): Appearance {
  const probe = document.createElement('div');
  probe.style.color = 'light-dark(white, black)';
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color === 'rgb(255, 255, 255)' ? 'light' : 'dark';
}
