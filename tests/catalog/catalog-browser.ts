// The built catalogue in a browser without a window, shared by the tests of a file.
import { type Browser, chromium } from 'playwright';
import { afterAll, beforeAll } from 'vitest';
import { serve } from './static-server.ts';

export const CATALOG = 'storybook-static';

/** Starts browser and server before the tests of a file and stops them afterwards. */
export function useCatalog() {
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

  return {
    /** Opens an entry on its own and waits until it is shown; an entry that fails to render is an error. */
    async openEntry(entry: string, appearance: 'light' | 'dark') {
      const page = await browser.newPage({ colorScheme: appearance });
      await page.goto(`${server.url}/iframe.html?id=${entry}&viewMode=story`);
      await page.locator('body.sb-show-main, body.sb-show-errordisplay').waitFor();
      const error = page.locator('body.sb-show-errordisplay #error-message');
      const message = (await error.count()) === 0 ? undefined : await error.innerText();
      return { page, message };
    },
  };
}
