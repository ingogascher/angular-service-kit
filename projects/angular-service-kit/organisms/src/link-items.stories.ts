import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { NAVIGATION } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { LinkItems } from './link-items';

const meta: Meta<LinkItems> = {
  title: 'Organisms/Link items',
  component: LinkItems,
  decorators: [applicationConfig(storySession())],
};

export default meta;

export const Default: StoryObj<LinkItems> = {
  args: { links: NAVIGATION.items, labels: NAVIGATION.labels },
};
