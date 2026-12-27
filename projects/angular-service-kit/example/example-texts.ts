// The texts of the example app and of the catalogue.
import type { LoginLabels } from 'angular-service-kit/organisms/login-form';
import type { NewPasswordLabels } from 'angular-service-kit/organisms/new-password-form';

export const LOGIN: LoginLabels = {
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

export const NEW_PASSWORD: NewPasswordLabels = {
  currentPassword: 'Current password',
  newPassword: 'New password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  change: 'Change password',
  currentPasswordMissing: 'Please enter your current password.',
  newPasswordMissing: 'Please enter a new password.',
  newPasswordHint: 'At least 12 characters.',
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

export const MENU = {
  menu: 'User menu',
  signOut: 'Sign out',
  signOutFailed: 'Signing out does not work at the moment.',
};

export const RETRY = { message: 'The server does not answer.', retry: 'Try again' };

export const APPEARANCE = {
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
