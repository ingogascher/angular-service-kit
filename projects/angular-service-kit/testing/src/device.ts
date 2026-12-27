/// <reference types="@vitest/browser-playwright" />
import { cdp } from 'vitest/browser';
import type { Appearance } from 'angular-service-kit/theme';

/** Sets the appearance of the device through the browser and waits until the page has been told. */
export async function setDevice(appearance: Appearance): Promise<void> {
  const query = matchMedia(`(prefers-color-scheme: ${appearance})`);
  if (query.matches) {
    return;
  }
  const told = new Promise((resolve) => {
    query.addEventListener('change', resolve, { once: true });
  });
  await cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: appearance }],
  });
  await told;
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
