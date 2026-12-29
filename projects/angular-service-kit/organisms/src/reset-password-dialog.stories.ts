import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ACCOUNTS } from '../../example/example-texts';
import { LONG_ACCOUNT, storyDialog } from '../../example/story-accounts';
import { ResetPasswordDialog } from './reset-password-dialog';

const meta: Meta<ResetPasswordDialog> = {
  title: 'Organisms/Reset password dialog',
  component: ResetPasswordDialog,
  ...storyDialog(ResetPasswordDialog, { labels: ACCOUNTS, account: LONG_ACCOUNT }),
};

export default meta;

export const Default: StoryObj<ResetPasswordDialog> = {};
