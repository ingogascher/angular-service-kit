import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ACCOUNTS, ROLES } from '../../example/example-texts';
import { storyDialog } from '../../example/story-accounts';
import { CreateAccountDialog } from './create-account-dialog';

const meta: Meta<CreateAccountDialog> = {
  title: 'Organisms/Create account dialog',
  component: CreateAccountDialog,
  ...storyDialog(CreateAccountDialog, { labels: ACCOUNTS, roles: ROLES }),
};

export default meta;

export const Default: StoryObj<CreateAccountDialog> = {};
