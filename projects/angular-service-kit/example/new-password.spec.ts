import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PasswordRule } from 'angular-service-kit/session';
import {
  alert,
  loadNotes,
  login,
  newPassword,
  openApp,
  openSecondPage,
  retry,
  returnToApp,
  secondPage,
  settled,
  signOut,
  startPage,
} from './example-pages';
import {
  CARLA,
  type ExampleAnswer,
  ExampleServer,
  PASSWORD_CHANGE_REQUIRED,
  SESSION_OVER,
  TOO_MANY_ATTEMPTS,
  UNAVAILABLE,
} from './example-server';
import { NEW_PASSWORD, RETRY } from './example-texts';

const CHANGE = 'POST /auth/password';
const NOTES = 'GET /notes';
const RENEW = 'POST /auth/refresh';
const CARLA_WITH_START_PASSWORD = { ...CARLA, must_change_password: true };

const brokenRule = (reason: PasswordRule): ExampleAnswer => ({
  status: 422,
  body: { error: 'invalid_user', reason },
});

describe('New password', () => {
  let server: ExampleServer;

  beforeEach(() => {
    server = new ExampleServer();
    server.signedIn = CARLA_WITH_START_PASSWORD;
  });

  const count = (request: string) => server.requests.filter((other) => other === request).length;

  it('002 TC-030: with a start password only the page for a new one is shown', async () => {
    // given: Carla has a start password

    // when
    openApp(server, '/second');

    // then
    await expect.element(newPassword.current).toBeVisible();
    await expect.element(newPassword.next).toBeVisible();
    await expect.element(signOut).toBeVisible();
    await expect.element(secondPage).not.toBeInTheDocument();
  });

  it('002 TC-030: with a password of her own the page is shown', async () => {
    // given
    server.signedIn = CARLA;

    // when
    openApp(server, '/second');

    // then
    await expect.element(secondPage).toBeVisible();
    await expect.element(newPassword.submit).not.toBeInTheDocument();
  });

  it('002 TC-030: the server reports the lock at opening, after renewing it is no longer needed', async () => {
    // given
    server.answers.set(RENEW, { status: 200, body: CARLA });

    // when
    openApp(server, '/second');

    // then
    await expect.element(secondPage).toBeVisible();
    await expect.element(newPassword.submit).not.toBeInTheDocument();
  });

  it('002 TC-042: the rule for the new password is known before sending', async () => {
    // given: the app names a hint for the field

    // when
    openApp(server);

    // then
    await expect
      .element(newPassword.next)
      .toHaveAccessibleDescription(NEW_PASSWORD.newPasswordHint);
  });

  it.each([
    { name: 'no longer needed', renewed: CARLA, expected: secondPage, hidden: newPassword.submit },
    {
      name: 'still needed',
      renewed: CARLA_WITH_START_PASSWORD,
      expected: newPassword.submit,
      hidden: secondPage,
    },
  ])(
    '002 TC-030: data is refused until the password is changed, after renewing: $name',
    async ({ renewed, expected, hidden }) => {
      // given
      server.signedIn = CARLA;
      await openSecondPage(server);
      // On a busy machine the double click alone takes longer than the second it would wait otherwise.
      const bothRefused = vi
        .waitUntil(() => count(NOTES) === 2, { timeout: 10_000 })
        .then(() => undefined);
      server.answers.set(NOTES, { ...PASSWORD_CHANGE_REQUIRED, after: bothRefused });
      server.answers.set(RENEW, { status: 200, body: renewed });

      // when
      await loadNotes.dblClick();

      // then
      await expect.poll(() => server.requests).toContain(RENEW);
      await settled();
      await expect.element(expected).toBeVisible();
      await expect.element(hidden).not.toBeInTheDocument();
      expect(count(RENEW)).toBe(1);
    },
  );

  it('002 TC-030: another refusal of data changes nothing', async () => {
    // given
    server.signedIn = CARLA;
    await openSecondPage(server);
    server.answers.set(NOTES, { status: 403, body: { error: 'forbidden' } });

    // when
    await loadNotes.click();

    // then
    await expect.poll(() => server.requests).toContain(NOTES);
    await settled();
    await expect.element(secondPage).toBeVisible();
    expect(server.requests).not.toContain(RENEW);
  });

  async function changePassword(): Promise<void> {
    await newPassword.current.fill('the start password');
    await newPassword.next.fill('a password of my own');
    await newPassword.submit.click();
  }

  it('002 TC-031: the changed password renews the session and leads to the start page', async () => {
    // given
    openApp(server);
    await expect.element(newPassword.submit).toBeVisible();
    server.requests.splice(0);

    // when
    await changePassword();

    // then
    await expect.element(startPage).toBeVisible();
    expect(server.requests).toContain(RENEW);
  });

  it.each([
    {
      name: 'too short',
      answer: brokenRule('too_short'),
      field: newPassword.next,
      message: NEW_PASSWORD.rules.too_short,
    },
    {
      name: 'equals the name',
      answer: brokenRule('equals_name'),
      field: newPassword.next,
      message: NEW_PASSWORD.rules.equals_name,
    },
    {
      name: 'equals the current one',
      answer: brokenRule('equals_current'),
      field: newPassword.next,
      message: NEW_PASSWORD.rules.equals_current,
    },
    {
      name: 'the current one is wrong',
      answer: { status: 401, body: { error: 'invalid_credentials' } },
      field: newPassword.current,
      message: NEW_PASSWORD.rejected,
    },
  ])('002 TC-031: a hint at the field: $name', async ({ answer, field, message }) => {
    // given
    server.answers.set(CHANGE, answer);
    openApp(server);

    // when
    await changePassword();

    // then
    await expect.element(field).toHaveAccessibleDescription(message);
    await expect.element(login.submit).not.toBeInTheDocument();
  });

  it.each([
    { name: 'too many attempts', answer: TOO_MANY_ATTEMPTS, message: NEW_PASSWORD.wait(90) },
    { name: 'unavailable', answer: UNAVAILABLE, message: NEW_PASSWORD.failed },
  ])('002 TC-031: a message: $name', async ({ answer, message }) => {
    // given
    server.answers.set(CHANGE, answer);
    openApp(server);

    // when
    await changePassword();

    // then
    await expect.element(alert).toHaveTextContent(message);
    await expect.element(newPassword.submit).toBeVisible();
  });

  it('002 TC-031: the session is over', async () => {
    // given
    server.answers.set(CHANGE, SESSION_OVER);
    openApp(server);

    // when
    await changePassword();

    // then
    await expect.element(login.submit).toBeVisible();
    await expect.element(login.hint).toBeVisible();
  });

  /** The password is changed, but the server does not renew the session. */
  async function changeWithoutRenewing(): Promise<void> {
    openApp(server);
    await expect.element(newPassword.submit).toBeVisible();
    server.answers.set(RENEW, UNAVAILABLE);
    await changePassword();
  }

  it('002 TC-031: changed, but renewing is disturbed', async () => {
    // given: the page for a new password

    // when
    await changeWithoutRenewing();

    // then
    await expect.element(alert).toHaveTextContent(RETRY.message);
    await expect.element(retry).toBeVisible();
    await expect.element(newPassword.submit).not.toBeInTheDocument();
    await expect.element(login.submit).not.toBeInTheDocument();
  });

  it('002 TC-031: changed, but renewing was disturbed: trying again leads to the start page', async () => {
    // given
    await changeWithoutRenewing();
    await expect.element(retry).toBeVisible();
    server.answers.delete(RENEW);

    // when
    await retry.click();

    // then
    await expect.element(startPage).toBeVisible();
    await expect.element(retry).not.toBeInTheDocument();
  });

  it('002 TC-038: the password was changed in another window', async () => {
    // given
    openApp(server);
    await expect.element(newPassword.submit).toBeVisible();
    server.signedIn = CARLA;

    // when
    returnToApp();

    // then
    await expect.element(startPage).toBeVisible();
  });
});
