import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular-vite';
import { AppearanceSwitcher } from 'angular-service-kit/molecules';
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
      labels: {
        group: 'Appearance',
        light: 'Light',
        dark: 'Dark',
        device: 'Like the device',
      },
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
