// A small app with a login, a page for a new password and two pages behind them, as an app builds it from the kit.
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  Component,
  type EnvironmentProviders,
  inject,
  type Provider,
  Service,
  signal,
} from '@angular/core';
import { provideRouter, RouterOutlet, type Routes } from '@angular/router';
import { RetryMessage } from 'angular-service-kit/molecules';
import {
  LoginForm,
  type LoginLabels,
  NewPasswordForm,
  type NewPasswordLabels,
  SignOutButton,
  UserMenu,
} from 'angular-service-kit/organisms';
import {
  loginGuard,
  newPasswordGuard,
  sessionInterceptor,
  SessionStore,
  signedInGuard,
} from 'angular-service-kit/session';
import { AppShell } from 'angular-service-kit/templates';
import type { ExampleServer } from './example-server';

export const LOGIN: LoginLabels = {
  name: 'Name',
  password: 'Password',
  showPassword: 'Show',
  hidePassword: 'Hide',
  signIn: 'Sign in',
  nameMissing: 'The name is missing',
  passwordMissing: 'The password is missing',
  rejected: 'Name or password is wrong',
  wait: (seconds) => `Try again in ${String(seconds)} seconds`,
  failed: 'Signing in does not work',
  ended: 'Please sign in again',
};
export const NEW_PASSWORD: NewPasswordLabels = {
  currentPassword: 'Current password',
  newPassword: 'New password',
  showPassword: 'Show',
  hidePassword: 'Hide',
  change: 'Change',
  currentPasswordMissing: 'The current password is missing',
  newPasswordMissing: 'The new password is missing',
  rejected: 'The current password is wrong',
  rules: {
    too_short: 'Too short',
    too_long: 'Too long',
    equals_name: 'Equals the name',
    equals_current: 'Equals the current password',
  },
  wait: (seconds) => `Try again in ${String(seconds)} seconds`,
  failed: 'Changing does not work',
};
export const MENU = {
  menu: 'User menu',
  signOut: 'Sign out',
  signOutFailed: 'Signing out does not work',
};
export const RETRY = { message: 'The server does not answer', retry: 'Try again' };

/** What a person has loaded; it lives as long as the page, like the state of any app. */
@Service()
class Notes {
  private readonly http = inject(HttpClient);
  readonly text = signal('');

  load(): void {
    this.http.get<{ notes: string }>('/notes').subscribe({
      next: ({ notes }) => {
        this.text.set(notes);
      },
      error: () => {
        this.text.set('no notes');
      },
    });
  }
}

@Component({
  selector: 'kit-example-start-page',
  template: '<h1>Start page</h1><p>{{ notes.text() }}</p>',
})
class StartPage {
  protected readonly notes = inject(Notes);
}

@Component({
  selector: 'kit-example-second-page',
  template: `
    <h1>Second page</h1>
    <button type="button" (click)="notes.load()">Load notes</button>
    <p>{{ notes.text() }}</p>
  `,
})
class SecondPage {
  protected readonly notes = inject(Notes);
}

@Component({
  selector: 'kit-example-login-page',
  imports: [LoginForm],
  template: '<kit-login-form [labels]="labels" />',
})
class LoginPage {
  protected readonly labels = LOGIN;
}

@Component({
  selector: 'kit-example-new-password-page',
  imports: [NewPasswordForm, SignOutButton],
  template: `
    <kit-new-password-form [labels]="labels" />
    <kit-sign-out-button [labels]="menuLabels" />
  `,
})
class NewPasswordPage {
  protected readonly labels = NEW_PASSWORD;
  protected readonly menuLabels = MENU;
}

@Component({
  selector: 'kit-example-frame',
  imports: [AppShell, RouterOutlet, UserMenu],
  template: `
    <kit-app-shell>
      <kit-user-menu kitAppActions [labels]="labels" />
      <router-outlet />
    </kit-app-shell>
  `,
})
class Frame {
  protected readonly labels = MENU;
}

const ROUTES: Routes = [
  { path: 'login', component: LoginPage, canActivate: [loginGuard] },
  { path: 'new-password', component: NewPasswordPage, canActivate: [newPasswordGuard] },
  {
    path: '',
    component: Frame,
    canActivate: [signedInGuard],
    children: [
      { path: '', pathMatch: 'full', component: StartPage },
      { path: 'second', component: SecondPage },
    ],
  },
];

@Component({
  selector: 'kit-example-app',
  imports: [RetryMessage, RouterOutlet],
  template: `
    @if (session.unreachable()) {
      <kit-retry-message [labels]="labels" [busy]="session.checking()" (retry)="session.check()" />
    }
    <router-outlet />
  `,
})
export class ExampleApp {
  protected readonly session = inject(SessionStore);
  protected readonly labels = RETRY;
}

export function exampleProviders(server: ExampleServer): (Provider | EnvironmentProviders)[] {
  return [
    provideRouter(ROUTES),
    provideHttpClient(withInterceptors([sessionInterceptor, server.interceptor])),
  ];
}
