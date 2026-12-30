// What the tests see and do in the example app.
import { Location, LocationStrategy } from '@angular/common';
import { MockLocationStrategy } from '@angular/common/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { createApplication } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { OPEN_ANEW, SessionStore } from 'angular-service-kit/session';
import { RELOAD } from 'angular-service-kit/update';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import type { NavigationItem } from 'angular-service-kit/organisms';
import { ExampleApp, exampleProviders } from './example-app';
import type { ExampleServer } from './example-server';
import { LOGIN, MENU, NAVIGATION, NEW_PASSWORD, RETRY } from './example-texts';

export const button = (name: string) => page.getByRole('button', { name, exact: true });

export const startPage = page.getByRole('heading', { name: 'Start page' });
export const secondPage = page.getByRole('heading', { name: 'Second page' });
/** Three times as high as the window. */
export const longPage = page.getByRole('heading', { name: 'Long page' });
/** Needs nobody who is signed in. */
export const openPage = page.getByRole('heading', { name: 'Open page' });
export const loadNotes = button('Load notes');
export const loadForeignNotes = button('Load foreign notes');
export const noNotes = page.getByText('no notes');
export const header = page.getByRole('banner');
export const navigation = page.getByRole('navigation');
export const openNavigation = button(NAVIGATION.labels.menu);
export const retry = button(RETRY.retry);
export const menu = button(MENU.menu);
export const signOut = button(MENU.signOut);
/** The place for a message is always there, also without one. */
export const alert = page.getByRole('alert').filter({ hasText: /./ });

export const login = {
  name: page.getByRole('textbox', { name: LOGIN.name }),
  password: page.getByLabelText(LOGIN.password, { exact: true }),
  submit: button(LOGIN.signIn),
  progress: page.getByRole('progressbar', { includeHidden: true }),
  hint: page.getByText(LOGIN.ended),
};
export const newPassword = {
  current: page.getByLabelText(NEW_PASSWORD.currentPassword, { exact: true }),
  next: page.getByLabelText(NEW_PASSWORD.newPassword, { exact: true }),
  submit: button(NEW_PASSWORD.change),
};

/** Opens an address of the example app as in a new tab: only what the server knows is left from before. */
export function openApp(
  server: ExampleServer,
  address = '/',
  items: readonly NavigationItem[] = [],
): void {
  TestBed.resetTestingModule();
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [
      ...exampleProviders(server, items),
      {
        provide: OPEN_ANEW,
        useValue: (next: string) => {
          setTimeout(() => {
            openApp(server, next, items);
          });
        },
      },
      {
        provide: RELOAD,
        useFactory: (location: Location) => () => {
          setTimeout(() => {
            openApp(server, location.path(true), items);
          });
        },
        deps: [Location],
      },
    ],
  });
  TestBed.inject(Location).go(address);
  TestBed.createComponent(ExampleApp);
  TestBed.inject(Router).initialNavigation();
}

/** Opens the second page for the person the server knows and waits for it. */
export async function openSecondPage(server: ExampleServer): Promise<void> {
  openApp(server, '/second');
  await expect.element(secondPage).toBeVisible();
}

/** The server no longer has the code of the login page, as after an update of the app; a page loaded anew gets the new one. */
export function loseCodeOfLogin(): void {
  const router = TestBed.inject(Router);
  router.resetConfig(
    router.config.map(({ component, ...route }) =>
      route.path === 'login'
        ? { ...route, loadComponent: () => Promise.reject(new Error('the code is gone')) }
        : { ...route, ...(component !== undefined && { component }) },
    ),
  );
}

/** Waits until every answer has arrived and the page shows what followed from it. */
export async function settled(): Promise<void> {
  await TestBed.inject(ApplicationRef).whenStable();
}

export async function signInAs(name: string): Promise<void> {
  await login.name.fill(name);
  await login.password.fill('a long password');
  await login.submit.click();
}

/** Signs out in a second window of the same app, which has an address of its own. */
export async function signOutInAnotherWindow(server: ExampleServer): Promise<void> {
  const window = await createApplication({
    providers: [
      ...exampleProviders(server, []),
      { provide: LocationStrategy, useClass: MockLocationStrategy },
    ],
  });
  const session = window.injector.get(SessionStore);
  await session.known;
  await session.signOut();
  window.destroy();
}

/** Leaves the app and comes back to it, as with another tab or a locked phone. */
export function returnToApp(): void {
  document.dispatchEvent(new Event('visibilitychange'));
}

/** Comes back to the app from another window; both were visible all the time. */
export function returnToWindow(): void {
  window.dispatchEvent(new Event('focus'));
}
