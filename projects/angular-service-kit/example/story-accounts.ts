import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  Component,
  inject,
  Injector,
  input,
  type OnInit,
  type Type,
} from '@angular/core';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { applicationConfig, moduleMetadata } from '@storybook/angular-vite';
import { type Account, AccountsStore } from 'angular-service-kit/accounts';
import { openDialog } from 'angular-service-kit/dialog';
import { type ExampleAccount, ExampleServer } from './example-server';
import { storySession } from './story-session';

const LONG_NAME = 'A.person-with-the-longest-name.that-still-fits-into-64-characters';
const ACCOUNTS: readonly ExampleAccount[] = [
  { user_id: '1', name: 'carla', role: 'admin', active: true },
  { user_id: '2', name: LONG_NAME, role: 'user', active: false },
];
/** The one the dialogs are about. */
export const LONG_ACCOUNT: Account = { id: '2', name: LONG_NAME, role: 'user', active: false };

/** What an entry of the catalogue gets instead of a server with accounts. */
export function storyAccounts(server = new ExampleServer()): ApplicationConfig {
  server.accounts = ACCOUNTS;
  return {
    providers: [
      ...storySession().providers,
      provideHttpClient(withInterceptors([server.interceptor])),
      // The check of the contrast would otherwise meet a dialog that is still half transparent.
      { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
    ],
  };
}

/** Opens a dialog as soon as the entry is shown, above a page: without one the entry has no height and counts as hidden. */
@Component({
  selector: 'kit-story-dialog',
  template: '<p>The page below the dialog</p>',
  providers: [AccountsStore],
})
class StoryDialog implements OnInit {
  readonly content = input.required<Type<unknown>>();
  readonly data = input<unknown>();
  private readonly injector = inject(Injector);

  ngOnInit(): void {
    openDialog(this.injector, this.content(), { data: this.data() });
  }
}

/** An entry of the catalogue that is a dialog. */
export const storyDialog = (content: Type<unknown>, data: object) => ({
  decorators: [applicationConfig(storyAccounts()), moduleMetadata({ imports: [StoryDialog] })],
  render: () => ({
    props: { content, data },
    template: '<kit-story-dialog [content]="content" [data]="data" />',
  }),
});
