import type { Page } from 'playwright';
import { expect, test } from 'vitest';
import { useCatalog } from './catalog-browser.ts';

const SWITCHER = 'molecules-appearance-switcher--default';
const APP_SHELL = 'templates-app-shell--default';
/** WCAG 2.2, 1.4.11: what shows a state stands out from what is next to it. axe does not measure it. */
const LEAST_CONTRAST = 3;

const catalog = useCatalog();

/** The colour a style really has: the browser answers with `rgb(…)`. */
const colorOf = async (page: Page, element: string, property: string, pseudo = '') =>
  String(
    await page.evaluate(
      `getComputedStyle(document.querySelector('${element}'), '${pseudo}').${property}`,
    ),
  );

function luminance(color: string): number {
  const channels = Array.from(color.matchAll(/[\d.]+/g), ([digits]) => Number(digits) / 255);
  const [red = 0, green = 0, blue = 0] = channels.map((value) =>
    value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(one: string, other: string): number {
  const [dark = 0, bright = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (bright + 0.05) / (dark + 0.05);
}

test.each(['light', 'dark'] as const)(
  '001 TC-038: choice and keyboard focus of the switcher stand out in %s',
  async (appearance) => {
    // given
    const { page } = await catalog.openEntry(SWITCHER, appearance);

    // when
    await page.keyboard.press('Tab');

    // then
    const chosen = '.mat-button-toggle-checked';
    const ring = `${chosen} button:focus-visible.mat-focus-indicator`;
    const surface = await colorOf(page, chosen, 'backgroundColor');
    expect(await colorOf(page, ring, 'display', '::before')).toBe('block');
    expect(
      contrast(surface, await colorOf(page, 'body', 'backgroundColor')),
    ).toBeGreaterThanOrEqual(LEAST_CONTRAST);
    expect(
      contrast(surface, await colorOf(page, ring, 'borderTopColor', '::before')),
    ).toBeGreaterThanOrEqual(LEAST_CONTRAST);
  },
);

test.each([
  { width: 320, fontSize: '100%' },
  { width: 1024, fontSize: '100%' },
  { width: 320, fontSize: '200%' },
  { width: 1024, fontSize: '200%' },
])(
  '001 TC-039: the header holds its actions, $width px wide, letters at $fontSize',
  async ({ width, fontSize }) => {
    // given
    const { page } = await catalog.openEntry(APP_SHELL, 'light');
    await page.setViewportSize({ width, height: 640 });

    // when
    await page.addStyleTag({ content: `html { font-size: ${fontSize}; }` });

    // then
    const header = await page.locator('mat-toolbar').boundingBox();
    const actions = await page.locator('kit-appearance-switcher').boundingBox();
    if (header === null || actions === null) {
      throw new Error('header or actions are not shown');
    }
    expect(actions.y).toBeGreaterThan(header.y);
    expect(actions.y + actions.height).toBeLessThan(header.y + header.height);
    expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(width);
  },
);
