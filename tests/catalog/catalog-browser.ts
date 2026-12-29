// The built catalogue in a browser without a window, shared by the tests of a file.
import { type Browser, chromium, type Page } from 'playwright';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { isJsonObject, readJsonObject } from '../../projects/angular-service-kit/tools/json.ts';
import { serve } from './static-server.ts';

const CATALOG = 'storybook-static';
/** Every entry of the built catalogue. */
export function catalogEntries(): string[] {
  const { entries } = readJsonObject(`${CATALOG}/index.json`);
  return Object.values(isJsonObject(entries) ? entries : {})
    .filter(isJsonObject)
    .filter(({ type }) => type === 'story')
    .map(({ id }) => String(id));
}

/** Without the check that the catalogue starts on its own: axe refuses a second run at the same time. */
const NO_OWN_CHECK = 'globals=a11y.manual:!true';

/** Starts browser and server before the tests of a file and stops them afterwards. */
export function useCatalog() {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof serve>>;

  beforeAll(async () => {
    server = await serve(CATALOG);
    browser = await chromium.launch();
  });

  // Left open, the pages of a file fill the memory, and every further one is slower.
  afterEach(async () => {
    await Promise.all(browser.contexts().map((context) => context.close()));
  });

  afterAll(async () => {
    await browser.close();
    server.stop();
  });

  return {
    /** Opens an entry on its own and waits until it is shown; an entry that fails to render is an error. */
    async openEntry(entry: string, appearance: 'light' | 'dark') {
      const page = await browser.newPage({ colorScheme: appearance });
      await page.goto(`${server.url}/iframe.html?id=${entry}&viewMode=story&${NO_OWN_CHECK}`);
      await page.locator('body.sb-show-main, body.sb-show-errordisplay').waitFor();
      const error = page.locator('body.sb-show-errordisplay #error-message');
      const message = (await error.count()) === 0 ? undefined : await error.innerText();
      return { page, message };
    },

    /** Leaves an entry for a page of the same address with this content; what the browser stores stays. */
    async openPage(page: Page, content: string) {
      const address = `${server.url}/page.html`;
      await page.route(address, (route) =>
        route.fulfill({
          contentType: 'text/html',
          headers: { 'Content-Security-Policy': "default-src 'self'" },
          body: content,
        }),
      );
      await page.goto(address);
    },
  };
}
