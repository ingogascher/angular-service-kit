import { expect, test } from 'vitest';
import { catalogEntries, useCatalog } from './catalog-browser.ts';

const NARROW = { width: 320, height: 640 };

const catalog = useCatalog();

test.each(catalogEntries())('001 TC-037: %s fits into 320 px', async (entry) => {
  // given
  const { page } = await catalog.openEntry(entry, 'light');

  // when
  await page.setViewportSize(NARROW);

  // then
  expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(NARROW.width);
});
