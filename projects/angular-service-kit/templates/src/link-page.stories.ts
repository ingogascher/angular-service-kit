import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { NAVIGATION, OPERATIONS } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { LinkPage } from './link-page';

const meta: Meta<LinkPage> = {
  title: 'Templates/Link page',
  component: LinkPage,
  decorators: [applicationConfig(storySession())],
};

export default meta;

export const Default: StoryObj<LinkPage> = {
  args: {
    links: [OPERATIONS],
    labels: { title: 'Operations', newTab: NAVIGATION.labels.newTab },
  },
};
