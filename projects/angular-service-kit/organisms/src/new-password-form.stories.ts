import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { NEW_PASSWORD } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { NewPasswordForm } from './new-password-form';

const meta: Meta<NewPasswordForm> = {
  title: 'Organisms/New password form',
  component: NewPasswordForm,
  parameters: { layout: 'padded' },
  decorators: [applicationConfig(storySession())],
};

export default meta;

export const Default: StoryObj<NewPasswordForm> = {
  args: { labels: NEW_PASSWORD },
};
