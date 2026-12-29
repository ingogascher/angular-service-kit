import type { Meta, StoryObj } from '@storybook/angular-vite';
import { within } from 'storybook/test';
import { ACCOUNTS } from '../../example/example-texts';
import { LONG_ACCOUNT, storyDialog } from '../../example/story-accounts';
import { ResetPasswordDialog } from './reset-password-dialog';
import { StartPassword } from './start-password';

const meta: Meta<StartPassword> = {
  title: 'Organisms/Start password',
  component: StartPassword,
  ...storyDialog(ResetPasswordDialog, { labels: ACCOUNTS, account: LONG_ACCOUNT }),
  play: async ({ canvasElement, userEvent }) => {
    const screen = within(canvasElement.ownerDocument.body);
    await userEvent.click(await screen.findByRole('button', { name: ACCOUNTS.resetDialog.reset }));
    await screen.findByRole('button', { name: ACCOUNTS.startPassword.copy });
  },
};

export default meta;

export const Default: StoryObj<StartPassword> = {};
