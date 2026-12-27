import { LocationStrategy } from '@angular/common';
import { MockLocationStrategy } from '@angular/common/testing';
import { type ApplicationConfig, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import type { LoginLabels, NewPasswordLabels } from 'angular-service-kit/organisms';
import { type Person, SessionStore } from 'angular-service-kit/session';

const ADMIN: Person = {
  id: '5b0f3c52-8f0e-4c43-9f0a-6d1c2b7e4a03',
  name: 'A.person-with-the-longest-name.that-still-fits-into-64-characters',
  role: 'admin',
  mustChangePassword: false,
};

/**
 * What an entry of the catalogue gets instead of a server: an admin with a long name, for whom nothing works,
 * on the start page of the app.
 */
export function storySession({ ended = false } = {}): ApplicationConfig {
  return {
    providers: [
      provideRouter([{ path: '**', children: [] }]),
      { provide: LocationStrategy, useClass: MockLocationStrategy },
      {
        provide: SessionStore,
        useValue: {
          person: signal(ADMIN),
          ended: signal(ended),
          signIn: () => Promise.resolve({ kind: 'rejected' }),
          signOut: () => Promise.resolve(false),
          changePassword: () => Promise.resolve({ kind: 'rule', rule: 'too_short' }),
        },
      },
    ],
  };
}

export const LOGIN_LABELS: LoginLabels = {
  name: 'Name',
  password: 'Password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  signIn: 'Sign in',
  nameMissing: 'Please enter your name.',
  passwordMissing: 'Please enter your password.',
  rejected: 'Name or password is wrong.',
  wait: (seconds) => `Too many attempts. Please wait ${String(seconds)} seconds.`,
  failed: 'Signing in does not work at the moment.',
  ended: 'Please sign in again.',
};

export const NEW_PASSWORD_LABELS: NewPasswordLabels = {
  currentPassword: 'Current password',
  newPassword: 'New password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  change: 'Change password',
  currentPasswordMissing: 'Please enter your current password.',
  newPasswordMissing: 'Please enter a new password.',
  rejected: 'The current password is wrong.',
  rules: {
    too_short: 'The new password needs at least 12 characters.',
    too_long: 'The new password may have at most 128 characters.',
    equals_name: 'The new password must not be your name.',
    equals_current: 'The new password must differ from the current one.',
  },
  wait: (seconds) => `Too many attempts. Please wait ${String(seconds)} seconds.`,
  failed: 'Changing the password does not work at the moment.',
};

export const MENU_LABELS = {
  menu: 'User menu',
  signOut: 'Sign out',
  signOutFailed: 'Signing out does not work at the moment.',
};

export const APPEARANCE_LABELS = {
  group: 'Appearance',
  light: 'Light',
  dark: 'Dark',
  device: 'Like the device',
};

export const NAVIGATION = {
  items: [
    { text: 'Overview', address: '/' },
    { text: 'Settings', address: '/settings' },
    { text: 'Operations', address: '/operations/', newTab: true, role: 'admin' },
  ],
  labels: { navigation: 'Main', newTab: 'opens in a new tab' },
};
