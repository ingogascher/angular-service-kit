import { TestBed } from '@angular/core/testing';
import { NewVersion } from 'angular-service-kit/update';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openApp, returnToApp, settled, startPage } from './example-pages';
import { CARLA, ExampleServer, NO_CONNECTION } from './example-server';

const ASK = 'GET index.html';
/** Asked once at every start of the app. */
const WHO = 'GET /auth/me';
const NEW_PAGE = { status: 200, body: '<script src="main-NEWNEW22.js" type="module"></script>' };

const passMinutes = async (minutes: number) => {
  await vi.advanceTimersByTimeAsync(minutes * 60_000);
};

const nothing = () => Promise.resolve();

describe('Asking for a new version', () => {
  let server: ExampleServer;

  beforeEach(async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    server = new ExampleServer();
    server.signedIn = CARLA;
    server.answers.set(ASK, NEW_PAGE);
    openApp(server);
    await expect.element(startPage).toBeVisible();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** The device lets the app sleep: the clock goes on, nothing in the app happens. */
  function sleep(minutes: number): void {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    returnToApp();
    vi.setSystemTime(Date.now() + minutes * 60_000);
  }

  it.each([
    { what: '14 minutes pass', prepare: nothing, act: () => passMinutes(14), knows: false },
    { what: '15 minutes pass', prepare: nothing, act: () => passMinutes(15), knows: true },
    {
      what: 'somebody returns after 20 minutes',
      prepare: () => {
        sleep(20);
        return Promise.resolve();
      },
      act: () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
        returnToApp();
        return Promise.resolve();
      },
      knows: true,
    },
    {
      what: 'the first question fails and 15 more minutes pass',
      prepare: async () => {
        server.answers.set(ASK, NO_CONNECTION);
        await passMinutes(15);
        await vi.waitUntil(() => server.requests.includes(ASK));
        await settled();
        server.answers.set(ASK, NEW_PAGE);
      },
      act: () => passMinutes(15),
      knows: true,
    },
  ])('016 TC-008: $what, the app knows of it: $knows', async ({ prepare, act, knows }) => {
    // given
    await prepare();
    const before = document.body.textContent;

    // when
    await act();

    // then
    await settled();
    await expect.poll(() => TestBed.inject(NewVersion).available()).toBe(knows);
    expect(document.body.textContent).toBe(before);
  });

  it('016 TC-008: the browser brings the old page back, the app is opened anew once', async () => {
    // given
    await passMinutes(15);
    const old = TestBed.inject(NewVersion);
    await expect.poll(() => old.available()).toBe(true);
    const starts = () => server.requests.filter((request) => request === WHO).length;
    const before = starts();

    // when
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));

    // then
    await expect.poll(starts).toBe(before + 1);
    await expect.element(startPage).toBeVisible();
    await settled();
    expect(starts()).toBe(before + 1);
    expect(TestBed.inject(NewVersion)).not.toBe(old);
  });
});
