import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { type Browser, chromium } from 'playwright';
import { afterAll, beforeAll, expect, test } from 'vitest';
import {
  isJsonObject,
  parseJsonObject,
  readJsonObject,
} from '../../projects/angular-service-kit/tools/json.ts';
import { serve } from './static-server.ts';

const CATALOG = 'storybook-static';
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const { entries: catalogEntries } = readJsonObject(`${CATALOG}/index.json`);
const entries = Object.values(isJsonObject(catalogEntries) ? catalogEntries : {})
  .filter(isJsonObject)
  .filter(({ type }) => type === 'story')
  .map(({ id }) => String(id));

let browser: Browser;
let server: Awaited<ReturnType<typeof serve>>;

beforeAll(async () => {
  server = await serve(CATALOG);
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser.close();
  server.stop();
});

/** Opens an entry on its own and waits until it is shown; an entry that fails to render is an error. */
async function openEntry(entry: string, appearance: 'light' | 'dark') {
  const page = await browser.newPage({ colorScheme: appearance });
  await page.goto(`${server.url}/iframe.html?id=${entry}&viewMode=story`);
  await page.locator('body.sb-show-main, body.sb-show-errordisplay').waitFor();
  const error = page.locator('body.sb-show-errordisplay #error-message');
  const message = (await error.count()) === 0 ? undefined : await error.innerText();
  return { page, message };
}

test.each(
  entries.flatMap((entry) => [
    { entry, appearance: 'light' as const },
    { entry, appearance: 'dark' as const },
  ]),
)('001 TC-024: $entry is accessible in $appearance', async ({ entry, appearance }) => {
  // given
  const { page, message } = await openEntry(entry, appearance);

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
