import type { Meta, StoryObj } from '@storybook/angular-vite';
import { INSTALL } from '../../example/example-texts';
import { storyDialog } from '../../example/story-accounts';
import { InstallDialog, type InstallDialogData } from './install-dialog';

const ON_IPHONE: InstallDialogData = { labels: INSTALL, way: 'iphone' };
const ON_ANDROID: InstallDialogData = { labels: INSTALL, way: 'android' };

const meta: Meta<InstallDialog> = {
  title: 'Organisms/Install dialog',
  component: InstallDialog,
};

export default meta;

export const Iphone: StoryObj<InstallDialog> = storyDialog(InstallDialog, ON_IPHONE);
export const Android: StoryObj<InstallDialog> = storyDialog(InstallDialog, ON_ANDROID);
