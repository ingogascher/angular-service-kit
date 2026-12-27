// What the tests see and do in the example app.
import { Location } from '@angular/common';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { OPEN_ANEW } from 'angular-service-kit/session';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import type { NavigationItem } from 'angular-service-kit/organisms';
import { ExampleApp, exampleProviders } from './example-app';
import type { ExampleServer } from './example-server';
import { LOGIN, MENU, NEW_PASSWORD, RETRY } from './example-texts';

export const button = (name: string) => page.getByRole('button', { name, exact: true });

export const startPage = page.getByRole('heading', { name: 'Start page' });
export const secondPage = page.getByRole('heading', { name: 'Second page' });
export const loadNotes = button('Load notes');
export const loadForeignNotes = button('Load foreign notes');
export const noNotes = page.getByText('no notes');
export const navigation = page.getByRole('navigation');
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

/** Waits until every answer has arrived and the page shows what followed from it. */
export async function settled(): Promise<void> {
  await TestBed.inject(ApplicationRef).whenStable();
}

export async function signInAs(name: string): Promise<void> {
  await login.name.fill(name);
  await login.password.fill('a long password');
  await login.submit.click();
}

/** Leaves the app and comes back to it, as with another tab or a locked phone. */
export function returnToApp(): void {
  document.dispatchEvent(new Event('visibilitychange'));
}

/** Comes back to the app from another window; both were visible all the time. */
export function returnToWindow(): void {
  window.dispatchEvent(new Event('focus'));
}
