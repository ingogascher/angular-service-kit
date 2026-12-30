// A small app with a login, a page for a new password and pages behind them, as an app builds it from the kit.
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  Component,
  type EnvironmentProviders,
  inject,
  InjectionToken,
  type Provider,
  Service,
  signal,
} from '@angular/core';
import { provideRouter, RouterOutlet, type Routes } from '@angular/router';
import { provideInstallOffer } from 'angular-service-kit/install';
import { RetryMessage } from 'angular-service-kit/molecules';
import {
  NavigationBar,
  type NavigationItem,
  SignOutButton,
  UserMenu,
} from 'angular-service-kit/organisms';
import { AccountManager } from 'angular-service-kit/organisms/account-manager';
import { InstallPrompt } from 'angular-service-kit/organisms/install-prompt';
import { LoginForm } from 'angular-service-kit/organisms/login-form';
import { NewPasswordForm } from 'angular-service-kit/organisms/new-password-form';
import {
  loginGuard,
  newPasswordGuard,
  sessionInterceptor,
  SessionStore,
  signedInGuard,
} from 'angular-service-kit/session';
import { AppShell } from 'angular-service-kit/templates';
import { provideNewVersion } from 'angular-service-kit/update';
import type { ExampleServer } from './example-server';
import {
  ACCOUNTS,
  INSTALL,
  LOGIN,
  MENU,
  NAVIGATION,
  NEW_PASSWORD,
  RETRY,
  ROLES,
} from './example-texts';

/** Belongs to somebody else, who knows nothing about the session. */
export const FOREIGN_NOTES = 'https://service.example/notes';

/** The points of the navigation, different from test to test. */
const ITEMS = new InjectionToken<readonly NavigationItem[]>('ITEMS');

/** What a person has loaded; it lives as long as the page, like the state of any app. */
@Service()
class Notes {
  private readonly http = inject(HttpClient);
  readonly text = signal('');

  load(address: string): void {
    this.http.get<{ notes: string }>(address).subscribe({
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
  imports: [InstallPrompt],
  template: `
    <h1>Start page</h1>
    <p>{{ notes.text() }}</p>
    <kit-install-prompt [labels]="install" />
  `,
})
class StartPage {
  protected readonly install = INSTALL;
  protected readonly notes = inject(Notes);
}

@Component({
  selector: 'kit-example-second-page',
  template: `
    <h1>Second page</h1>
    <button type="button" (click)="notes.load('/notes')">Load notes</button>
    <button type="button" (click)="notes.load(foreignNotes)">Load foreign notes</button>
    <p>{{ notes.text() }}</p>
  `,
})
class SecondPage {
  protected readonly foreignNotes = FOREIGN_NOTES;
  protected readonly notes = inject(Notes);
}

@Component({
  selector: 'kit-example-long-page',
  template: '<div [style.block-size.px]="height"><h1>Long page</h1></div>',
})
class LongPage {
  protected readonly height = 3 * innerHeight;
}

@Component({
  selector: 'kit-example-accounts-page',
  imports: [AccountManager],
  template: `
    <h1>Accounts</h1>
    <kit-account-manager [labels]="labels" [roles]="roles" />
  `,
})
class AccountsPage {
  protected readonly labels = ACCOUNTS;
  protected readonly roles = ROLES;
}

@Component({
  selector: 'kit-example-open-page',
  template: '<h1>Open page</h1>',
})
class OpenPage {}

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
  imports: [AppShell, NavigationBar, RouterOutlet, UserMenu],
  template: `
    <kit-app-shell>
      <kit-user-menu kitAppActions [labels]="labels" />
      <kit-navigation-bar kitAppNavigation [items]="items" [labels]="navigationLabels" />
      <router-outlet />
    </kit-app-shell>
  `,
})
class Frame {
  protected readonly labels = MENU;
  protected readonly items = inject(ITEMS);
  protected readonly navigationLabels = NAVIGATION.labels;
}

const ROUTES: Routes = [
  { path: 'open', component: OpenPage },
  { path: 'login', component: LoginPage, canActivate: [loginGuard] },
  { path: 'new-password', component: NewPasswordPage, canActivate: [newPasswordGuard] },
  {
    path: '',
    component: Frame,
    canActivate: [signedInGuard],
    children: [
      { path: '', pathMatch: 'full', component: StartPage },
      { path: 'second', component: SecondPage },
      { path: 'second/long', component: LongPage },
      { path: 'second/more/long', component: LongPage },
      { path: 'long', component: LongPage },
      { path: 'accounts', component: AccountsPage },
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
    <div [hidden]="session.unreachable()"><router-outlet /></div>
  `,
})
export class ExampleApp {
  protected readonly session = inject(SessionStore);
  protected readonly labels = RETRY;
}

export function exampleProviders(
  server: ExampleServer,
  items: readonly NavigationItem[],
): (Provider | EnvironmentProviders)[] {
  return [
    { provide: ITEMS, useValue: items },
    provideRouter(ROUTES),
    provideInstallOffer(),
    provideNewVersion(),
    provideHttpClient(withInterceptors([sessionInterceptor, server.interceptor])),
  ];
}
