import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from 'vitest';
import {
  isJsonObject,
  parseJsonObject,
  readJsonObject,
} from '../../projects/angular-service-kit/tools/json.ts';
import { CATALOG, useCatalog } from './catalog-browser.ts';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const { entries: catalogEntries } = readJsonObject(`${CATALOG}/index.json`);
const entries = Object.values(isJsonObject(catalogEntries) ? catalogEntries : {})
  .filter(isJsonObject)
  .filter(({ type }) => type === 'story')
  .map(({ id }) => String(id));

const catalog = useCatalog();

test.each(
  entries.flatMap((entry) => [
    { entry, appearance: 'light' as const },
    { entry, appearance: 'dark' as const },
  ]),
)('001 TC-024: $entry is accessible in $appearance', async ({ entry, appearance }) => {
  // given
  const { page, message } = await catalog.openEntry(entry, appearance);

  // when
  await page.evaluate(AXE);
  const report = await page.evaluate(
    `axe.run(document, { runOnly: ${JSON.stringify(WCAG_22_AA)} })
      .then(({ violations }) => JSON.stringify({ violations: violations.map(({ id, nodes }) =>
        id + ': ' + nodes.map(({ html }) => html).join(' ')) }))`,
  );

  // then
  expect(message).toBeUndefined();
  expect(parseJsonObject(String(report), 'axe')).toEqual({ violations: [] });
});
