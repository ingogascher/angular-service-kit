import type { Page } from 'playwright';
import { expect, test } from 'vitest';
import { useCatalog } from './catalog-browser.ts';

const SCRIPT = 'projects/angular-service-kit/browser/appearance.js';
const SWITCHER = 'molecules-appearance-switcher--default';
/** A page as an app has it before Angular starts: only the script of the kit, no inline script. */
const PAGE =
  '<!doctype html><html lang="en"><head><title>App</title><script src="/appearance.js"></script></head></html>';
/** What the browser reports for a page that sets nothing itself; there the theme file follows the device. */
const NOTHING_SET = 'normal';

/** Two frames: Angular has shown the last click by then. */
const SHOWN = 'new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))';

const catalog = useCatalog();

/** The switcher of the kit after these choices, so that key and value in the storage are the ones of the kit. */
async function choose(...choices: readonly string[]) {
  const { page } = await catalog.openEntry(SWITCHER, 'light');
  for (const name of choices) {
    await page.getByRole('radio', { name, exact: true }).click();
  }
  await page.evaluate(SHOWN);
  return page;
}

const colorScheme = (page: Page) =>
  page.evaluate('getComputedStyle(document.documentElement).colorScheme');

/** Reloads as the app does and answers with what the page shows without Angular. */
async function reload(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  await page.route('**/appearance.js', (route) => route.fulfill({ path: SCRIPT }));
  await catalog.openPage(page, PAGE);
  return { errors, shown: await colorScheme(page) };
}

test.each([
  { choices: ['Dark'], expected: 'dark' },
  { choices: ['Light'], expected: 'light' },
  { choices: ['Dark', 'Like the device'], expected: 'light dark' },
])(
  '001 TC-035: before Angular starts, the page has the appearance chosen last: $choices',
  async ({ choices, expected }) => {
    // given
    const page = await choose(...choices);
    const chosen = await colorScheme(page);

    // when
    const { errors, shown } = await reload(page);

    // then
    expect({ chosen, shown, errors }).toEqual({ chosen: expected, shown: expected, errors: [] });
  },
);

test.each([
  { name: 'nothing is chosen', choices: [], change: '' },
  {
    name: 'the stored value is unknown',
    choices: ['Dark'],
    change: "Object.keys(localStorage).forEach((key) => localStorage.setItem(key, 'sepia'))",
  },
  {
    name: 'the browser forbids storage',
    choices: ['Dark'],
    change:
      "Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } })",
  },
])(
  '001 TC-035: before Angular starts, the page stays as it is when $name',
  async ({ choices, change }) => {
    // given
    const page = await choose(...choices);
    await page.addInitScript(change);

    // when
    const { errors, shown } = await reload(page);

    // then
    expect({ shown, errors }).toEqual({ shown: NOTHING_SET, errors: [] });
  },
);
