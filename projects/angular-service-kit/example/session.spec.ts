import { TestBed } from '@angular/core/testing';
import { PlatformLocation } from '@angular/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import {
  alert,
  loadForeignNotes,
  loadNotes,
  login,
  loseCodeOfLogin,
  menu,
  noNotes,
  openApp,
  openPage,
  openSecondPage,
  retry,
  returnToApp,
  returnToWindow,
  secondPage,
  settled,
  signInAs,
  signOut,
  signOutInAnotherWindow,
  startPage,
} from './example-pages';
import { FOREIGN_NOTES } from './example-app';
import {
  CARLA,
  DARIO,
  ExampleServer,
  NO_CONNECTION,
  SESSION_OVER,
  UNAVAILABLE,
} from './example-server';
import { MENU, RETRY } from './example-texts';

const WHO = 'GET /auth/me';

describe('Session', () => {
  let server: ExampleServer;

  beforeEach(() => {
    server = new ExampleServer();
    server.signedIn = CARLA;
  });

  const questions = () => server.requests.filter((request) => request === WHO).length;

  it('002 TC-010: signing out leads to the login without a hint', async () => {
    // given
    openApp(server);
    await menu.click();

    // when
    await signOut.click();

    // then
    await expect.element(login.submit).toBeVisible();
    await expect.element(login.hint).not.toBeInTheDocument();
    expect(server.signedIn).toBeUndefined();
  });

  it.each([
    { name: 'unavailable', answer: UNAVAILABLE },
    { name: 'no connection', answer: NO_CONNECTION },
  ])('002 TC-010: signing out fails: $name', async ({ answer }) => {
    // given
    server.answers.set('POST /auth/logout', answer);
    openApp(server);
    await menu.click();

    // when
    await signOut.click();

    // then
    await expect.element(alert).toHaveTextContent(MENU.signOutFailed);
    await settled();
    await expect.element(startPage).toBeVisible();
    await expect.element(login.submit).not.toBeInTheDocument();
  });

  it.each([
    { name: 'still signed in', answers: [] },
    { name: 'unavailable', answers: [UNAVAILABLE] },
    { name: 'no connection', answers: [NO_CONNECTION] },
  ])('002 TC-011: returning changes nothing: $name', async ({ answers }) => {
    // given
    await openSecondPage(server);
    const before = questions();
    for (const answer of answers) {
      server.answers.set(WHO, answer);
    }

    // when
    returnToApp();

    // then
    await expect.poll(questions).toBe(before + 1);
    await settled();
    await expect.element(secondPage).toBeVisible();
    await expect.element(login.submit).not.toBeInTheDocument();
  });

  it.each([
    {
      name: 'returning',
      use: () => {
        returnToApp();
        return Promise.resolve();
      },
    },
    { name: 'loading data', use: () => loadNotes.click() },
  ])('002 TC-011: the session is over, $name leads to the login with a hint', async ({ use }) => {
    // given
    await openSecondPage(server);
    server.signedIn = undefined;

    // when
    await use();

    // then
    await expect.element(login.submit).toBeVisible();
    await expect.element(login.hint).toBeVisible();
  });

  it.each([
    {
      name: 'from a foreign service',
      prepare: async () => {
        server.answers.set(`GET ${FOREIGN_NOTES}`, SESSION_OVER);
        await openSecondPage(server);
        return () => loadForeignNotes.click();
      },
    },
    {
      name: 'to a request from before signing in again',
      prepare: async () => {
        let refuse: () => void = () => undefined;
        const refused = new Promise<void>((resolve) => {
          refuse = resolve;
        });
        await openSecondPage(server);
        server.answers.set('GET /notes', { ...SESSION_OVER, after: refused });
        await loadNotes.click();
        server.signedIn = undefined;
        returnToApp();
        await expect.element(login.hint).toBeVisible();
        await signInAs(CARLA.name);
        await expect.element(secondPage).toBeVisible();
        return () => {
          refuse();
          return Promise.resolve();
        };
      },
    },
  ])('002 TC-011: a refusal $name changes nothing', async ({ prepare }) => {
    // given
    const receiveRefusal = await prepare();

    // when
    await receiveRefusal();

    // then
    await expect.element(noNotes).toBeVisible();
    await settled();
    await expect.element(secondPage).toBeVisible();
    await expect.element(login.submit).not.toBeInTheDocument();
  });

  /** Carla has loaded her notes on the second page, then her session ended and the login is shown. */
  async function endSessionOnSecondPage(): Promise<void> {
    await openSecondPage(server);
    await loadNotes.click();
    await expect.element(page.getByText(`notes of ${CARLA.name}`)).toBeVisible();
    server.signedIn = undefined;
    returnToApp();
    await expect.element(login.hint).toBeVisible();
  }

  it('002 TC-013: the same person signs in again and is back on the same page', async () => {
    // given
    await endSessionOnSecondPage();

    // when
    await signInAs(CARLA.name);

    // then
    await expect.element(secondPage).toBeVisible();
    expect(TestBed.inject(PlatformLocation).pathname).toBe('/second');
  });

  it('002 TC-013: another person signs in and finds nothing of the last one', async () => {
    // given
    await endSessionOnSecondPage();

    // when
    await signInAs(DARIO.name);

    // then
    await expect.element(startPage).toBeVisible();
    expect(TestBed.inject(PlatformLocation).pathname).toBe('/');
    expect(document.body.textContent).not.toContain(CARLA.name);
  });

  const views = { secondPage, login: login.submit, retry };

  it.each([
    { name: 'signed in', signedIn: CARLA, answers: [], expected: 'secondPage' },
    { name: 'not signed in', signedIn: undefined, answers: [], expected: 'login' },
    { name: 'no answer again', signedIn: CARLA, answers: [NO_CONNECTION], expected: 'retry' },
  ])('002 TC-015: trying again: $name', async ({ signedIn, answers, expected }) => {
    // given
    server.answers.set(WHO, UNAVAILABLE);
    server.signedIn = signedIn;
    openApp(server, '/second');
    await expect.element(page.getByText(RETRY.message)).toBeVisible();
    server.answers.delete(WHO);
    for (const answer of answers) {
      server.answers.set(WHO, answer);
    }

    // when
    await retry.click();

    // then
    await expect.poll(questions).toBe(2);
    for (const [view, element] of Object.entries(views)) {
      await expect.poll(() => element.query() !== null).toBe(view === expected);
    }
  });

  it.each([
    {
      name: 'signing out',
      act: async () => {
        await menu.click();
        await signOut.click();
      },
    },
    {
      name: 'the end of the session',
      act: async () => {
        server.signedIn = undefined;
        await loadNotes.click();
      },
    },
  ])('002 TC-044: $name, the code of the login can no longer be loaded', async ({ act }) => {
    // given
    await openSecondPage(server);
    loseCodeOfLogin();

    // when
    await act();

    // then
    await expect.element(login.submit).toBeVisible();
    await expect.element(secondPage).not.toBeInTheDocument();
  });

  it('002 TC-038: signing in in another window opens the start page in this one', async () => {
    // given
    server.signedIn = undefined;
    openApp(server, '/login');
    await expect.element(login.submit).toBeVisible();
    server.signedIn = CARLA;

    // when
    returnToApp();

    // then
    await expect.element(startPage).toBeVisible();
  });

  it('002 TC-038: nobody has signed in in another window, the hint remains', async () => {
    // given
    await endSessionOnSecondPage();
    const before = questions();

    // when
    returnToApp();

    // then
    await expect.poll(questions).toBe(before + 1);
    await settled();
    await expect.element(login.hint).toBeVisible();
    await expect.element(login.submit).toBeVisible();
  });

  it.each([
    { name: 'without a return to this one', comeBack: () => undefined },
    { name: 'then a return to this one', comeBack: returnToApp },
  ])('002 TC-038: signing out in another window, $name: no hint appears', async ({ comeBack }) => {
    // given
    await openSecondPage(server);

    // when
    await signOutInAnotherWindow(server);
    comeBack();

    // then
    await expect.element(login.submit).toBeVisible();
    await settled();
    await expect.element(login.hint).not.toBeInTheDocument();
    await expect.element(login.submit).toBeVisible();
  });

  it('002 TC-038: this window saw the end first, then the news of signing out: the start page follows', async () => {
    // given
    await endSessionOnSecondPage();
    server.signedIn = CARLA;
    await signOutInAnotherWindow(server);
    await expect.element(login.hint).not.toBeInTheDocument();

    // when
    await signInAs(CARLA.name);

    // then
    await expect.element(startPage).toBeVisible();
  });

  it('002 TC-038: a page for everybody stays when somebody signs in in another window', async () => {
    // given
    server.signedIn = undefined;
    openApp(server, '/open');
    await expect.element(openPage).toBeVisible();
    await expect.poll(questions).toBe(1);
    await settled();
    server.signedIn = CARLA;

    // when
    returnToApp();

    // then
    await expect.poll(questions).toBe(2);
    await settled();
    await expect.element(openPage).toBeVisible();
    await expect.element(startPage).not.toBeInTheDocument();
  });

  it('002 TC-038: another person has signed in in a second visible window', async () => {
    // given
    await openSecondPage(server);
    await loadNotes.click();
    await expect.element(page.getByText(`notes of ${CARLA.name}`)).toBeVisible();
    server.signedIn = DARIO;

    // when
    returnToWindow();

    // then
    await expect.element(startPage).toBeVisible();
    expect(document.body.textContent).not.toContain(CARLA.name);
  });
});
