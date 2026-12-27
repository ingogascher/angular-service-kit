import {
  applicationConfig,
  type Meta,
  moduleMetadata,
  type StoryObj,
} from '@storybook/angular-vite';
import { RetryMessage } from 'angular-service-kit/molecules';
import { SignOutButton } from 'angular-service-kit/organisms';
import { LoginForm } from 'angular-service-kit/organisms/login-form';
import { NewPasswordForm } from 'angular-service-kit/organisms/new-password-form';
import { LOGIN, MENU, NEW_PASSWORD } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { StandalonePage } from './standalone-page';

const meta: Meta<StandalonePage> = {
  title: 'Templates/Standalone page',
  component: StandalonePage,
  decorators: [moduleMetadata({ imports: [RetryMessage] })],
};

export default meta;

export const Default: StoryObj<StandalonePage> = {
  render: () => ({
    props: { labels: { message: 'The server does not answer.', retry: 'Try again' } },
    template: `
      <kit-standalone-page>
        <span kitPageIcon aria-hidden="true">◆</span>
        <kit-retry-message [labels]="labels" />
      </kit-standalone-page>
    `,
  }),
};

export const SigningIn: StoryObj<StandalonePage> = {
  decorators: [applicationConfig(storySession()), moduleMetadata({ imports: [LoginForm] })],
  render: () => ({
    props: { labels: LOGIN },
    template: `
      <kit-standalone-page>
        <span kitPageIcon aria-hidden="true">◆</span>
        <kit-login-form [labels]="labels" />
      </kit-standalone-page>
    `,
  }),
};

export const ChangingThePassword: StoryObj<StandalonePage> = {
  decorators: [
    applicationConfig(storySession()),
    moduleMetadata({ imports: [NewPasswordForm, SignOutButton] }),
  ],
  render: () => ({
    props: { labels: NEW_PASSWORD, signOut: MENU },
    template: `
      <kit-standalone-page>
        <kit-new-password-form [labels]="labels" />
        <kit-sign-out-button [labels]="signOut" />
      </kit-standalone-page>
    `,
  }),
};
