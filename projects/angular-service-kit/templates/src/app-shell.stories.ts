import {
  applicationConfig,
  type Meta,
  moduleMetadata,
  type StoryObj,
} from '@storybook/angular-vite';
import { AppearanceSwitcher } from 'angular-service-kit/molecules/appearance-switcher';
import { NavigationBar, UserMenu } from 'angular-service-kit/organisms';
import { SnapItem, SnapList } from 'angular-service-kit/organisms/snap-list';
import { APPEARANCE, MENU, NAVIGATION } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { AppShell } from './app-shell';

const meta: Meta<AppShell> = {
  title: 'Templates/App shell',
  component: AppShell,
  decorators: [
    applicationConfig(storySession()),
    moduleMetadata({ imports: [AppearanceSwitcher] }),
  ],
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

/** Icon and name lead to the start page. The navigation stands beside the page, or behind a button in a narrow window. */
export const SignedIn: StoryObj<AppShell> = {
  decorators: [moduleMetadata({ imports: [NavigationBar, UserMenu] })],
  render: () => ({
    props: { appearance: APPEARANCE, menu: MENU, points: NAVIGATION },
    template: `
      <kit-app-shell home="/">
        <span kitAppIcon aria-hidden="true">◆</span>
        <span kitAppName>Name of the app</span>
        <kit-user-menu kitAppActions [labels]="menu">
          <kit-appearance-switcher [labels]="appearance" />
        </kit-user-menu>
        <kit-navigation-bar
          kitAppNavigation
          [items]="points.items"
          [labels]="points.labels"
        />
        <p>The page</p>
      </kit-app-shell>
    `,
  }),
};

/** The page is filled from edge to edge below the header. */
export const FilledPage: StoryObj<AppShell> = {
  decorators: [moduleMetadata({ imports: [SnapItem, SnapList] })],
  render: () => ({
    template: `
      <kit-app-shell>
        <span kitAppName>Name of the app</span>
        <kit-snap-list>
          <kit-snap-item><h2>First</h2><a href="#first">A link</a></kit-snap-item>
          <kit-snap-item><h2>Second</h2><a href="#second">A link</a></kit-snap-item>
        </kit-snap-list>
      </kit-app-shell>
    `,
  }),
};
