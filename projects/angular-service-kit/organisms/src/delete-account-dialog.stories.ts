import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ACCOUNTS } from '../../example/example-texts';
import { LONG_ACCOUNT, storyDialog } from '../../example/story-accounts';
import { DeleteAccountDialog } from './delete-account-dialog';

const meta: Meta<DeleteAccountDialog> = {
  title: 'Organisms/Delete account dialog',
  component: DeleteAccountDialog,
  ...storyDialog(DeleteAccountDialog, { labels: ACCOUNTS, account: LONG_ACCOUNT }),
};

export default meta;

export const Default: StoryObj<DeleteAccountDialog> = {};
