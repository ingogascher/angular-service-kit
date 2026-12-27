import { TestBed } from '@angular/core/testing';
import { PlatformLocation } from '@angular/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { MENU, RETRY } from './example-app';
import {
  alert,
  loadNotes,
  login,
  menu,
  openApp,
  openSecondPage,
  retry,
  returnToApp,
  secondPage,
  settled,
  signInAs,
  signOut,
  startPage,
} from './example-pages';
import { CARLA, DARIO, ExampleServer, NO_CONNECTION, UNAVAILABLE } from './example-server';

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
});
