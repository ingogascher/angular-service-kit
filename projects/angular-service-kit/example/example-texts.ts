// The texts of the example app and of the catalogue.
import type { AccountRole } from 'angular-service-kit/accounts';
import type { NavigationItem, NavigationLabels } from 'angular-service-kit/organisms';
import type { AccountManagerLabels } from 'angular-service-kit/organisms/account-manager';
import type { InstallLabels } from 'angular-service-kit/organisms/install-prompt';
import type { LoginLabels } from 'angular-service-kit/organisms/login-form';
import type { NewPasswordLabels } from 'angular-service-kit/organisms/new-password-form';
import type { PasswordDialogLabels } from 'angular-service-kit/organisms/password-dialog';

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

export const PASSWORD_DIALOG: PasswordDialogLabels = {
  ...NEW_PASSWORD,
  title: 'Change your password',
  cancel: 'Cancel',
  changed: 'The password has been changed.',
};

export const MENU = {
  menu: 'User menu',
  signOut: 'Sign out',
  signOutFailed: 'Signing out does not work at the moment.',
};

export const INSTALL: InstallLabels = {
  title: 'Put the app on your home screen',
  close: 'Close',
  iphone: {
    introduction: 'It then opens like any other app:',
    share: 'Tap “Share”.',
    shareHidden: 'You do not see it? It is behind the button next to the address.',
    addToHomeScreen: 'Choose “Add to Home Screen”.',
    add: 'Tap “Add”.',
    signInAgain: 'You sign in there once more.',
  },
  android: { introduction: 'It then opens like any other app.', install: 'Install' },
};

export const RETRY = { message: 'The server does not answer.', retry: 'Try again' };

export const ROLES: readonly AccountRole[] = [
  { value: 'user', text: 'Person', assign: 'Take the role of an admin' },
  { value: 'admin', text: 'Admin', assign: 'Make an admin' },
];

export const ACCOUNTS: AccountManagerLabels = {
  loading: 'Loading the accounts',
  loadFailed: { message: 'The accounts cannot be loaded.', retry: 'Load again' },
  create: 'New account',
  menu: (name) => `Actions for ${name}`,
  blocked: 'blocked',
  block: 'Block',
  unblock: 'Unblock',
  resetPassword: 'Reset password',
  delete: 'Delete',
  cancel: 'Cancel',
  failed: 'That does not work at the moment.',
  lastAdmin: 'There has to be an admin.',
  createDialog: {
    title: 'Create an account',
    name: 'Name',
    role: 'Role',
    create: 'Create',
    nameMissing: 'Please enter a name.',
    nameTaken: 'This name is taken.',
    nameInvalid: 'Only letters without accents, digits and . _ - @ + are possible.',
  },
  resetDialog: {
    title: (name) => `Reset the password of ${name}?`,
    question: 'The old password is no longer valid.',
    reset: 'Reset',
  },
  deleteDialog: {
    title: (name) => `Delete ${name}?`,
    warning: 'All data of this person are lost.',
    name: 'Enter the name to confirm',
    delete: 'Delete for good',
  },
  startPassword: {
    title: (name) => `Start password for ${name}`,
    hint: 'It has to be changed when signing in for the first time.',
    copy: 'Copy',
    copied: 'Copied',
    close: 'Close',
  },
};

export const APPEARANCE = {
  group: 'Appearance',
  light: 'Light',
  dark: 'Dark',
  device: 'Like the device',
};

export const OVERVIEW: NavigationItem = {
  text: 'Overview',
  address: '/',
  icon: 'M4 11 12 4l8 7v9H4z',
};
export const OPERATIONS: NavigationItem = {
  text: 'Operations',
  address: '/operations/',
  icon: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  newTab: true,
  role: 'admin',
};

export const NAVIGATION: {
  readonly items: readonly NavigationItem[];
  readonly labels: NavigationLabels;
} = {
  items: [
    OVERVIEW,
    {
      text: 'Settings',
      address: '/settings',
      icon: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
    },
    OPERATIONS,
  ],
  labels: { navigation: 'Main', menu: 'Open navigation', newTab: 'opens in a new tab' },
};
