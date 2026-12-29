import type { Meta, StoryObj } from '@storybook/angular-vite';
import { PASSWORD_DIALOG } from '../../example/example-texts';
import { storyDialog } from '../../example/story-accounts';
import { PasswordDialog } from './password-dialog';

const meta: Meta<PasswordDialog> = {
  title: 'Organisms/Password dialog',
  component: PasswordDialog,
  ...storyDialog(PasswordDialog, PASSWORD_DIALOG),
};

export default meta;

export const Default: StoryObj<PasswordDialog> = {};
