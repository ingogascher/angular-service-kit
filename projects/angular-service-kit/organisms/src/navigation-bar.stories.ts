import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { NAVIGATION, storySession } from '../../example/story-session';
import { NavigationBar } from './navigation-bar';

const meta: Meta<NavigationBar> = {
  title: 'Organisms/Navigation bar',
  component: NavigationBar,
  decorators: [applicationConfig(storySession())],
};

export default meta;

export const Default: StoryObj<NavigationBar> = {
  args: NAVIGATION,
};
