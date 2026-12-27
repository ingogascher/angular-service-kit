import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LOGIN } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { LoginForm } from './login-form';

const meta: Meta<LoginForm> = {
  title: 'Organisms/Login form',
  component: LoginForm,
  parameters: { layout: 'padded' },
  args: { labels: LOGIN },
};

export default meta;

export const Default: StoryObj<LoginForm> = {
  decorators: [applicationConfig(storySession())],
};

export const SessionEnded: StoryObj<LoginForm> = {
  decorators: [applicationConfig(storySession({ ended: true }))],
};

export const FieldsEmpty: StoryObj<LoginForm> = {
  decorators: [applicationConfig(storySession())],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
  },
};
