import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { NAVIGATION } from '../../example/example-texts';
import { storySession } from '../../example/story-session';
import { PlainLinks } from './plain-links';

const meta: Meta<PlainLinks> = {
  title: 'Organisms/Plain links',
  component: PlainLinks,
  decorators: [applicationConfig(storySession())],
};

export default meta;

export const Default: StoryObj<PlainLinks> = {
  args: { links: NAVIGATION.items, labels: NAVIGATION.labels },
};
