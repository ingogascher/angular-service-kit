import {
  applicationConfig,
  type Meta,
  moduleMetadata,
  type StoryObj,
} from '@storybook/angular-vite';
import { AppearanceSwitcher } from 'angular-service-kit/molecules';
import { NavigationBar, UserMenu } from 'angular-service-kit/organisms';
import { APPEARANCE, MENU, NAVIGATION } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { AppShell } from './app-shell';

const meta: Meta<AppShell> = {
  title: 'Templates/App shell',
  component: AppShell,
  decorators: [moduleMetadata({ imports: [AppearanceSwitcher] })],
};

export default meta;

export const Default: StoryObj<AppShell> = {
  render: () => ({
    props: {
      labels: APPEARANCE,
    },
    template: `
      <kit-app-shell>
        <span kitAppIcon aria-hidden="true">◆</span>
        <span kitAppName>A rather long name of the app</span>
        <kit-appearance-switcher kitAppActions [labels]="labels" />
        <p>The page</p>
      </kit-app-shell>
    `,
  }),
};

export const SignedIn: StoryObj<AppShell> = {
  decorators: [
    applicationConfig(storySession()),
    moduleMetadata({ imports: [NavigationBar, UserMenu] }),
  ],
  render: () => ({
    props: { appearance: APPEARANCE, menu: MENU, navigation: NAVIGATION },
    template: `
      <kit-app-shell>
        <span kitAppIcon aria-hidden="true">◆</span>
        <span kitAppName>Name of the app</span>
        <kit-user-menu kitAppActions [labels]="menu">
          <kit-appearance-switcher [labels]="appearance" />
        </kit-user-menu>
        <kit-navigation-bar
          kitAppNavigation
          [items]="navigation.items"
          [labels]="navigation.labels"
        />
        <p>The page</p>
      </kit-app-shell>
    `,
  }),
};
