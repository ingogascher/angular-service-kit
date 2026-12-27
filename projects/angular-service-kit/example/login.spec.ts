import { beforeEach, describe, expect, it } from 'vitest';
import {
  alert,
  button,
  login,
  menu,
  openApp,
  secondPage,
  settled,
  signInAs,
  signOut,
  startPage,
} from './example-pages';
import {
  CARLA,
  ExampleServer,
  NO_CONNECTION,
  TOO_MANY_ATTEMPTS,
  UNAVAILABLE,
} from './example-server';
import { LOGIN } from './example-texts';

const LOGIN_REQUEST = 'POST /auth/login';

describe('Login', () => {
  let server: ExampleServer;

  beforeEach(() => {
    server = new ExampleServer();
  });

  const loginRequests = () => server.requests.filter((request) => request === LOGIN_REQUEST);

  it.each([
    { shown: 'hidden', before: [], press: LOGIN.showPassword, type: 'text' },
    {
      shown: 'readable',
      before: [LOGIN.showPassword],
      press: LOGIN.hidePassword,
      type: 'password',
    },
  ])('002 TC-003: the password is $shown, a press changes it', async ({ before, press, type }) => {
    // given
    openApp(server, '/login');
    await login.password.fill('a long password');
    for (const name of before) {
      await button(name).click();
    }

    // when
    await button(press).click();

    // then
    await expect.element(login.password).toHaveAttribute('type', type);
    await expect.element(login.password).toHaveValue('a long password');
  });

  it.each([
    {
      reached: 'the second page was opened',
      address: '/second',
      name: CARLA.name,
      expected: secondPage,
    },
    { reached: 'the login was opened', address: '/login', name: CARLA.name, expected: startPage },
    {
      reached: 'entering spaces around the name',
      address: '/login',
      name: `  ${CARLA.name} `,
      expected: startPage,
    },
  ])('002 TC-004: signing in after $reached', async ({ address, name, expected }) => {
    // given
    openApp(server, address);

    // when
    await signInAs(name);

    // then
    await expect.element(expected).toBeVisible();
  });

  it('002 TC-004: signing in after signing out on the second page leads to the start page', async () => {
    // given
    server.signedIn = CARLA;
    openApp(server, '/second');
    await menu.click();
    await signOut.click();

    // when
    await signInAs(CARLA.name);

    // then
    await expect.element(startPage).toBeVisible();
  });

  it.each([
    { name: 'wrong or locked', answer: { status: 401 }, message: LOGIN.rejected },
    { name: 'too many attempts', answer: TOO_MANY_ATTEMPTS, message: LOGIN.wait(90) },
    { name: 'too many attempts, no waiting time', answer: { status: 429 }, message: LOGIN.failed },
    { name: 'foreign origin', answer: { status: 403 }, message: LOGIN.failed },
    { name: 'unavailable', answer: UNAVAILABLE, message: LOGIN.failed },
    { name: 'no connection', answer: NO_CONNECTION, message: LOGIN.failed },
  ])('002 TC-005: signing in fails: $name', async ({ answer, message }) => {
    // given
    server.answers.set(LOGIN_REQUEST, answer);
    openApp(server, '/login');

    // when
    await signInAs(CARLA.name);

    // then
    await expect.element(alert).toHaveTextContent(message);
    await expect.element(login.name).toHaveValue(CARLA.name);
  });

  it.each([
    {
      empty: 'the name is empty',
      name: '',
      password: 'a long password',
      field: login.name,
      message: LOGIN.nameMissing,
    },
    {
      empty: 'the password is empty',
      name: CARLA.name,
      password: '',
      field: login.password,
      message: LOGIN.passwordMissing,
    },
    {
      empty: 'the name is nothing but spaces',
      name: '   ',
      password: 'a long password',
      field: login.name,
      message: LOGIN.nameMissing,
    },
  ])('002 TC-006: $empty', async ({ name, password, field, message }) => {
    // given
    openApp(server, '/login');
    await login.name.fill(name);
    await login.password.fill(password);

    // when
    await login.submit.click();

    // then
    await expect.element(field).toHaveAccessibleDescription(message);
    await expect.element(field).toHaveFocus();
    expect(loginRequests()).toEqual([]);
  });

  it('002 TC-007: a second press while signing in', async () => {
    // given
    server.answers.set(LOGIN_REQUEST, { status: 401, after: new Promise(() => undefined) });
    openApp(server, '/login');
    await signInAs(CARLA.name);

    // when
    await login.submit.click({ force: true });

    // then
    await expect.element(login.submit).toHaveAttribute('aria-disabled', 'true');
    await expect.element(login.progress).toBeVisible();
    expect(loginRequests()).toHaveLength(1);
  });

  it('002 TC-008: somebody who is signed in opens the login', async () => {
    // given
    server.signedIn = CARLA;

    // when
    openApp(server, '/login');

    // then
    await expect.element(startPage).toBeVisible();
    await settled();
    await expect.element(login.submit).not.toBeInTheDocument();
  });
});
