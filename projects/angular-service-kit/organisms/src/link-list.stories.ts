import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { NAVIGATION } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { LinkList } from './link-list';

const meta: Meta<LinkList> = {
  title: 'Organisms/Link list',
  component: LinkList,
  decorators: [applicationConfig(storySession())],
};

export default meta;

export const Default: StoryObj<LinkList> = {
  args: { links: NAVIGATION.items, labels: NAVIGATION.labels },
};
