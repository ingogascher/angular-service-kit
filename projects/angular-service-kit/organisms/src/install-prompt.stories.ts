import type { Meta, StoryObj } from '@storybook/angular-vite';
import { INSTALL } from '../../example/example-texts';
import { InstallPrompt } from './install-prompt';

const meta: Meta<InstallPrompt> = {
  title: 'Organisms/Install prompt',
  component: InstallPrompt,
  args: { labels: INSTALL },
};

export default meta;

/** This browser has nothing to tell about: only the page around it is there. */
export const NothingToInstall: StoryObj<InstallPrompt> = {
  render: (args) => ({
    props: args,
    template: '<p>The page with the prompt</p><kit-install-prompt [labels]="labels" />',
  }),
};
