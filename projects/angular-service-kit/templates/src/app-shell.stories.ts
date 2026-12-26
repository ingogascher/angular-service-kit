import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import { AppShell } from './app-shell';

const meta: Meta<AppShell> = {
  title: 'Templates/App shell',
  component: AppShell,
  decorators: [moduleMetadata({ imports: [MatButton] })],
};

export default meta;

export const Default: StoryObj<AppShell> = {
  render: () => ({
    template: `
      <kit-app-shell>
        <span kitAppIcon aria-hidden="true">◆</span>
        <span kitAppName>Name of the app</span>
        <button kitAppActions matButton type="button">Action</button>
        <p>The page</p>
      </kit-app-shell>
    `,
  }),
};
