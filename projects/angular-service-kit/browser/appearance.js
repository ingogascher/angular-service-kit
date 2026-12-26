// Shows the page as chosen on this device before Angular starts, so that a reload never flashes in the other appearance.
// The index.html of an app loads this file in its head, without `defer` and `type="module"`. Key and values are the ones
// of AppearanceStore; tests/catalog/appearance-script.test.ts holds them together.
/* global document, localStorage */
{
  const COLOR_SCHEMES = { light: 'light', dark: 'dark', device: 'light dark' };
  try {
    const choice = localStorage.getItem('appearance');
    if (choice !== null && Object.hasOwn(COLOR_SCHEMES, choice)) {
      document.documentElement.style.colorScheme = COLOR_SCHEMES[choice];
    }
  } catch {
    // The browser forbids storage: nothing is remembered, the page follows the device.
  }
}
