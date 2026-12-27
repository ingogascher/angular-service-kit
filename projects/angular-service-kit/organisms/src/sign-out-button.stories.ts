import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { MENU } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { SignOutButton } from './sign-out-button';

const meta: Meta<SignOutButton> = {
  title: 'Organisms/Sign-out button',
  component: SignOutButton,
  parameters: { layout: 'padded' },
  decorators: [applicationConfig(storySession())],
};

export default meta;

export const Default: StoryObj<SignOutButton> = {
  args: { labels: MENU },
};
