import type { Meta, StoryObj } from '@storybook/angular-vite';
import { INSTALL } from '../../example/example-texts';
import { InstallPrompt } from './install-prompt';

const meta: Meta<InstallPrompt> = {
  title: 'Organisms/Install prompt',
  component: InstallPrompt,
  args: { labels: INSTALL },
};

export default meta;

export const NothingToInstall: StoryObj<InstallPrompt> = {};
