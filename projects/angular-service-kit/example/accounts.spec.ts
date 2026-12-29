import { beforeEach, describe, expect, it } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { alert, button, login, openApp, returnToApp } from './example-pages';
import {
  CARLA,
  type ExampleAccount,
  type ExampleAnswer,
  ExampleServer,
  textIn,
  UNAVAILABLE,
} from './example-server';
import { ACCOUNTS, ROLES } from './example-texts';

const LIST = 'GET /auth/users';
const CREATE = 'POST /auth/users';
const { createDialog, deleteDialog, resetDialog, startPassword } = ACCOUNTS;
const [PERSON, ADMIN] = ['Person', 'Admin'];

const account = (name: string, role: string, active = true): ExampleAccount => ({
  user_id: `id-of-${name}`,
  name,
  role,
  active,
});
/** The admin who is signed in. */
const OWN: ExampleAccount = { ...account('carla', 'admin'), user_id: CARLA.user_id };
const DARIO = account('dario', 'admin');
const BERND = account('bernd', 'user');
const BLOCKED = account('bernd', 'user', false);

const changeOf = ({ user_id }: ExampleAccount, change: string) =>
  `POST /auth/users/${user_id}/${change}`;
const deletionOf = ({ user_id }: ExampleAccount) => `DELETE /auth/users/${user_id}`;

/** Also while a dialog lies above the list, which hides it from screen readers. */
const rows = page
  .getByRole('main', { includeHidden: true })
  .getByRole('listitem', { includeHidden: true });
/** What the list says about each account, with the message at an account whose change failed. */
const shownAccounts = () =>
  rows
    .elements()
    .map((row) => (row instanceof HTMLElement ? row.innerText : '').split(/\s+/).join(' ').trim());
const menuOf = ({ name }: ExampleAccount) => button(ACCOUNTS.menu(name));
const action = (name: string) => page.getByRole('menuitem', { name, exact: true });
const dialog = page.getByRole('dialog');
const field = (name: string) => dialog.getByRole('textbox', { name });
const copy = button(startPassword.copy);
const close = button(startPassword.close);
const cancel = button(ACCOUNTS.cancel);

describe('Accounts', () => {
  let server: ExampleServer;

  beforeEach(() => {
    server = new ExampleServer();
    server.signedIn = { ...CARLA, role: 'admin' };
  });

  const count = (request: string) => server.requests.filter((other) => other === request).length;
  const sentPassword = (request: string) => textIn(server.contents.get(request), 'password');

  async function openAccounts(...accounts: readonly ExampleAccount[]): Promise<void> {
    server.accounts = accounts;
    openApp(server, '/accounts');
    await expect.poll(shownAccounts).toHaveLength(accounts.length);
  }

  async function choose(changed: ExampleAccount, name: string): Promise<void> {
    await menuOf(changed).click();
    await action(name).click();
  }

  async function openForm(name: string): Promise<void> {
    await openAccounts(OWN);
    await button(ACCOUNTS.create).click();
    await field(createDialog.name).fill(name);
  }

  async function openQuestion(changed: ExampleAccount): Promise<void> {
    await openAccounts(OWN, BERND);
    await choose(changed, ACCOUNTS.resetPassword);
    await expect.element(button(resetDialog.reset)).toBeVisible();
  }

  async function openDeletion(entered: string): Promise<void> {
    await openAccounts(OWN, BERND);
    await choose(BERND, ACCOUNTS.delete);
    await expect.element(dialog.getByText(deleteDialog.warning)).toBeVisible();
    await field(deleteDialog.name).fill(entered);
  }

  describe('List', () => {
    it('015 TC-001: by name, with the role, and blocked where it is', async () => {
      // given
      server.accounts = [DARIO, OWN, BLOCKED];

      // when
      openApp(server, '/accounts');

      // then
      await expect
        .poll(shownAccounts)
        .toEqual([`bernd ${PERSON} ${ACCOUNTS.blocked}`, `carla ${ADMIN}`, `dario ${ADMIN}`]);
      for (const one of [OWN, DARIO, BLOCKED]) {
        await expect.element(menuOf(one)).toBeVisible();
      }
    });

    it('015 TC-001: the own account has the same menu', async () => {
      // given
      await openAccounts(OWN, DARIO);

      // when
      await menuOf(OWN).click();

      // then
      await expect
        .poll(() =>
          page
            .getByRole('menuitem')
            .elements()
            .map((item) => item.textContent.trim()),
        )
        .toEqual([ROLES[0]?.assign, ACCOUNTS.block, ACCOUNTS.resetPassword, ACCOUNTS.delete]);
    });

    it('015 TC-001: no answer yet, progress', async () => {
      // given
      server.answers.set(LIST, { status: 200, after: new Promise(() => undefined) });

      // when
      openApp(server, '/accounts');

      // then
      await expect.element(page.getByRole('progressbar', { name: ACCOUNTS.loading })).toBeVisible();
    });

    it('015 TC-001: not to be had, a message, and the list after another attempt', async () => {
      // given
      server.accounts = [OWN];
      server.answers.set(LIST, UNAVAILABLE);
      openApp(server, '/accounts');
      await expect.element(alert).toHaveTextContent(ACCOUNTS.loadFailed.message);
      server.answers.delete(LIST);

      // when
      await button(ACCOUNTS.loadFailed.retry).click();

      // then
      await expect.poll(shownAccounts).toEqual([`carla ${ADMIN}`]);
    });
  });

  describe('Create', () => {
    it('015 TC-002: a person with a start password that is shown', async () => {
      // given
      await openForm('clara');

      // when
      await button(createDialog.create).click();

      // then
      await expect.element(dialog.getByText(startPassword.hint)).toBeVisible();
      expect(server.contents.get(CREATE)).toEqual({
        name: 'clara',
        role: 'user',
        password: sentPassword(CREATE),
      });
      await expect.element(dialog.getByText(sentPassword(CREATE), { exact: true })).toBeVisible();
      expect(shownAccounts()).toEqual([`carla ${ADMIN}`, `clara ${PERSON}`]);
    });

    const TAKEN: ExampleAnswer = { status: 409, body: { error: 'name_taken' } };
    const INVALID: ExampleAnswer = {
      status: 422,
      body: { error: 'invalid_user', reason: 'invalid_name' },
    };

    it.each([
      { what: 'no name', name: '', answer: undefined, hint: createDialog.nameMissing },
      { what: 'taken', name: 'dario', answer: TAKEN, hint: createDialog.nameTaken },
      { what: 'not allowed', name: 'jörg', answer: INVALID, hint: createDialog.nameInvalid },
    ])('015 TC-003: $what, a hint at the field', async ({ name, answer, hint }) => {
      // given
      if (answer !== undefined) {
        server.answers.set(CREATE, answer);
      }
      await openForm(name);

      // when
      await button(createDialog.create).click();

      // then
      await expect.element(field(createDialog.name)).toHaveAccessibleDescription(hint);
      await expect.element(field(createDialog.name)).toHaveValue(name);
      expect(count(CREATE)).toBe(answer === undefined ? 0 : 1);
      await expect.element(copy).not.toBeInTheDocument();
    });

    it('015 TC-003: the server is not available, a message', async () => {
      // given
      server.answers.set(CREATE, UNAVAILABLE);
      await openForm('clara');

      // when
      await button(createDialog.create).click();

      // then
      await expect.element(alert).toHaveTextContent(ACCOUNTS.failed);
      await expect.element(field(createDialog.name)).toHaveValue('clara');
      await expect.element(copy).not.toBeInTheDocument();
    });
  });

  describe('Start password', () => {
    beforeEach(async () => {
      await openForm('clara');
      await button(createDialog.create).click();
      await expect.element(copy).toBeVisible();
    });

    it('015 TC-005: copied, exactly this one is in the clipboard', async () => {
      // given
      const { targetInfo } = await cdp().send('Target.getTargetInfo');
      await cdp().send('Browser.grantPermissions', {
        permissions: ['clipboardReadWrite'],
        ...(targetInfo.browserContextId !== undefined && {
          browserContextId: targetInfo.browserContextId,
        }),
      });

      // when
      await copy.click();

      // then
      await expect.element(dialog.getByText(startPassword.copied, { exact: true })).toBeVisible();
      await expect(navigator.clipboard.readText()).resolves.toBe(sentPassword(CREATE));
    });

    it('015 TC-005: closed, it is nowhere to be found', async () => {
      // when
      await close.click();

      // then
      await expect.element(dialog).not.toBeInTheDocument();
      expect(document.documentElement.outerHTML).not.toContain(sentPassword(CREATE));
    });
  });

  describe('Change', () => {
    it.each([
      { was: BERND, name: ROLES[1]?.assign ?? '', then: `bernd ${ADMIN}` },
      { was: account('bernd', 'admin'), name: ROLES[0]?.assign ?? '', then: `bernd ${PERSON}` },
      { was: BERND, name: ACCOUNTS.block, then: `bernd ${PERSON} ${ACCOUNTS.blocked}` },
      { was: BLOCKED, name: ACCOUNTS.unblock, then: `bernd ${PERSON}` },
    ])('015 TC-006: $name, "$then" in the list', async ({ was, name, then }) => {
      // given
      await openAccounts(OWN, was);

      // when
      await choose(was, name);

      // then
      await expect.poll(shownAccounts).toEqual([then, `carla ${ADMIN}`]);
    });

    it('015 TC-006: blocking under way, the menu is locked', async () => {
      // given
      server.answers.set(changeOf(BERND, 'deactivate'), {
        status: 200,
        after: new Promise(() => undefined),
      });
      await openAccounts(OWN, BERND);
      await choose(BERND, ACCOUNTS.block);

      // when
      await menuOf(BERND).click({ force: true });

      // then
      await expect.element(menuOf(BERND)).toBeDisabled();
      await expect.element(action(ACCOUNTS.block)).not.toBeInTheDocument();
      expect(count(changeOf(BERND, 'deactivate'))).toBe(1);
    });

    it('015 TC-006: blocked, screen readers read what the account is now', async () => {
      // given
      await openAccounts(OWN, BERND);

      // when
      await choose(BERND, ACCOUNTS.block);

      // then
      await expect
        .element(page.getByText(`bernd, ${PERSON}, ${ACCOUNTS.blocked}`, { exact: true }))
        .toBeInTheDocument();
    });

    it('015 TC-006: reset and confirmed, the new start password is shown', async () => {
      // given
      await openQuestion(BERND);

      // when
      await button(resetDialog.reset).click();

      // then
      await expect.element(copy).toBeVisible();
      await expect
        .element(dialog.getByText(sentPassword(changeOf(BERND, 'password')), { exact: true }))
        .toBeVisible();
    });

    it('015 TC-006: reset and confirmed twice, only one start password is sent', async () => {
      // given
      await openQuestion(BERND);

      // when
      await button(resetDialog.reset).dblClick();

      // then
      await expect.element(copy).toBeVisible();
      expect(count(changeOf(BERND, 'password'))).toBe(1);
      await expect
        .element(dialog.getByText(sentPassword(changeOf(BERND, 'password')), { exact: true }))
        .toBeVisible();
    });

    it('015 TC-006: reset and cancelled, nothing is sent', async () => {
      // given
      await openQuestion(BERND);

      // when
      await cancel.click();

      // then
      await expect.element(dialog).not.toBeInTheDocument();
      expect(count(changeOf(BERND, 'password'))).toBe(0);
    });

    it('015 TC-006: reset under way, Escape and cancelling do not hide the new password', async () => {
      // given
      server.answers.set(changeOf(BERND, 'password'), {
        status: 200,
        after: new Promise(() => undefined),
      });
      await openQuestion(BERND);
      await button(resetDialog.reset).click();
      await expect.element(cancel).toBeDisabled();

      // when
      // eslint-disable-next-line @angular-eslint/no-experimental -- userEvent belongs to Vitest, not to Angular
      await userEvent.keyboard('{Escape}');

      // then
      await expect.element(dialog.getByText(resetDialog.question)).toBeVisible();
      expect(count(changeOf(BERND, 'password'))).toBe(1);
    });

    it('015 TC-006: the own password reset, the new one stays although the session is over', async () => {
      // given
      await openQuestion(OWN);

      // when
      await button(resetDialog.reset).click();

      // then
      await expect.element(copy).toBeVisible();
      returnToApp();
      await expect
        .element(login.submit.or(page.getByText('Sign in', { exact: true })))
        .toBeInTheDocument();
      await expect
        .element(dialog.getByText(sentPassword(changeOf(OWN, 'password')), { exact: true }))
        .toBeVisible();
    });

    it.each([
      { what: 'not available', answer: UNAVAILABLE, message: ACCOUNTS.failed },
      {
        what: 'the last admin',
        answer: { status: 409, body: { error: 'last_admin' } },
        message: ACCOUNTS.lastAdmin,
      },
    ])('015 TC-006: $what, a message and the list as before', async ({ answer, message }) => {
      // given
      await openAccounts(OWN, BERND);
      server.answers.set(changeOf(OWN, 'deactivate'), answer);

      // when
      await choose(OWN, ACCOUNTS.block);

      // then
      await expect.element(alert).toHaveTextContent(message);
      expect(shownAccounts()).toEqual([`bernd ${PERSON}`, `carla ${ADMIN} ${message}`]);
    });
  });

  describe('Delete', () => {
    it('015 TC-007: the name is entered, the account is gone', async () => {
      // given
      await openDeletion('bernd');

      // when
      await button(deleteDialog.delete).click();

      // then
      await expect.element(dialog).not.toBeInTheDocument();
      expect(shownAccounts()).toEqual([`carla ${ADMIN}`]);
      await expect.element(button(ACCOUNTS.create)).toHaveFocus();
    });

    it('015 TC-007: the name differs in one letter, locked and nothing is sent', async () => {
      // given
      await openDeletion('Bernd');

      // when
      await button(deleteDialog.delete).click({ force: true });

      // then
      await expect.element(button(deleteDialog.delete)).toBeDisabled();
      expect(count(deletionOf(BERND))).toBe(0);
    });

    it('015 TC-007: cancelled, the account stays', async () => {
      // given
      await openDeletion('bernd');

      // when
      await cancel.click();

      // then
      await expect.element(dialog).not.toBeInTheDocument();
      expect(count(deletionOf(BERND))).toBe(0);
      expect(shownAccounts()).toEqual([`bernd ${PERSON}`, `carla ${ADMIN}`]);
    });
  });
});
