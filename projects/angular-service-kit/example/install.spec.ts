import { Component, Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialogClose } from '@angular/material/dialog';
import { openDialog as openOtherDialog } from 'angular-service-kit/dialog';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { offerInstallation, openFromHomeScreen, USER_AGENTS, useBrowser } from './device';
import { button, login, openApp, settled, signInAs, startPage } from './example-pages';
import { CARLA, ExampleServer } from './example-server';
import { INSTALL } from './example-texts';

const dialog = page.getByRole('dialog', { name: INSTALL.title });
const install = button(INSTALL.android.install);

@Component({
  selector: 'kit-example-other-dialog',
  imports: [MatDialogClose],
  template: '<button type="button" mat-dialog-close>Done</button>',
})
class OtherDialog {}

describe('Installing the app', () => {
  let server: ExampleServer;

  beforeEach(() => {
    localStorage.clear();
    server = new ExampleServer();
    server.signedIn = CARLA;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Until a dialog would be there; its code is loaded already. */
  async function reacted(): Promise<void> {
    await settled();
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  /** Opens the start page and waits until a dialog would be there. */
  async function openStartPage(): Promise<void> {
    await import('angular-service-kit/organisms/install-dialog');
    openApp(server);
    await expect.element(startPage).toBeInTheDocument();
    await reacted();
  }

  it.each([
    { where: 'an iPhone with Safari', browser: USER_AGENTS.iphoneSafari, isShown: true },
    {
      where: 'an iPhone, from the home screen',
      browser: USER_AGENTS.iphoneSafari,
      prepare: openFromHomeScreen,
      isShown: false,
    },
    { where: 'an iPhone with Chrome', browser: USER_AGENTS.iphoneChrome, isShown: false },
    {
      where: 'Android with the browser of Samsung',
      browser: USER_AGENTS.androidSamsung,
      isShown: false,
    },
    { where: 'Windows with Chrome', browser: USER_AGENTS.windowsChrome, isShown: false },
  ])(
    '016 TC-002: on $where the dialog is there: $isShown',
    async ({ browser, prepare, isShown }) => {
      // given
      useBrowser(browser);
      prepare?.();

      // when
      await openStartPage();
      offerInstallation();

      // then
      await reacted();
      if (isShown) {
        await expect.element(dialog.getByText(INSTALL.iphone.share)).toBeVisible();
      } else {
        await expect.element(dialog).not.toBeInTheDocument();
      }
    },
  );

  describe('on Android with Chrome', () => {
    beforeEach(() => {
      useBrowser(USER_AGENTS.androidChrome);
    });

    /** The start page with the dialog, after the browser has offered the installation. */
    async function openDialog() {
      await openStartPage();
      const offer = offerInstallation();
      await expect.element(install).toBeVisible();
      return offer;
    }

    it('016 TC-006: without an offer of the browser there is no dialog', async () => {
      // given: no offer

      // when
      await openStartPage();

      // then
      await expect.element(dialog).not.toBeInTheDocument();
    });

    it('016 TC-006: an offer during the login leads to the dialog on the start page', async () => {
      // given
      server.signedIn = undefined;
      openApp(server, '/login');
      await expect.element(login.submit).toBeVisible();
      offerInstallation();

      // when
      await signInAs(CARLA.name);

      // then
      await expect.element(install).toBeVisible();
    });

    it('016 TC-006: an offer on the start page opens the dialog', async () => {
      // given
      await openStartPage();

      // when
      offerInstallation();

      // then
      await expect.element(install).toBeVisible();
    });

    it('016 TC-006: an offer during another dialog opens the dialog after that one', async () => {
      // given
      await openStartPage();
      openOtherDialog(TestBed.inject(Injector), OtherDialog);
      await expect.element(button('Done')).toBeVisible();
      offerInstallation();
      await reacted();

      // when
      await button('Done').click();

      // then
      await expect.element(install).toBeVisible();
    });

    it('016 TC-006: the button opens the question of the browser once', async () => {
      // given
      const offer = await openDialog();

      // when
      await install.dblClick();

      // then
      await expect.poll(() => offer.questions).toBe(1);
    });

    it.each(['accepted', 'dismissed'] as const)(
      '016 TC-006: the question is %s, the dialog closes',
      async (outcome) => {
        // given
        const offer = await openDialog();
        await install.click();

        // when
        offer.answer(outcome);

        // then
        await expect.element(dialog).not.toBeInTheDocument();
      },
    );

    it.each([
      {
        name: 'the question was answered',
        end: async (offer: ReturnType<typeof offerInstallation>) => {
          await install.click();
          offer.answer('dismissed');
        },
      },
      { name: 'the dialog was closed', end: () => button(INSTALL.close).click() },
    ])('016 TC-006: $name, a new offer opens nothing', async ({ end }) => {
      // given
      await end(await openDialog());
      await expect.element(dialog).not.toBeInTheDocument();

      // when
      await openStartPage();
      offerInstallation();

      // then
      await reacted();
      await expect.element(dialog).not.toBeInTheDocument();
    });
  });
});
