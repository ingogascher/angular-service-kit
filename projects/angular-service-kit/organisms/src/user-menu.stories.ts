import {
  applicationConfig,
  type Meta,
  moduleMetadata,
  type StoryObj,
} from '@storybook/angular-vite';
import { AppearanceSwitcher } from 'angular-service-kit/molecules';
import { APPEARANCE_LABELS, MENU_LABELS, storySession } from '../../example/story-session';
import { UserMenu } from './user-menu';

const meta: Meta<UserMenu> = {
  title: 'Organisms/User menu',
  component: UserMenu,
  parameters: { layout: 'padded' },
  decorators: [
    applicationConfig(storySession()),
    moduleMetadata({ imports: [AppearanceSwitcher] }),
  ],
  render: () => ({
    props: { labels: MENU_LABELS, appearance: APPEARANCE_LABELS },
    template: `
      <kit-user-menu [labels]="labels">
        <kit-appearance-switcher [labels]="appearance" />
      </kit-user-menu>
    `,
  }),
};

export default meta;

export const Closed: StoryObj<UserMenu> = {};

export const Open: StoryObj<UserMenu> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'User menu' }));
  },
};
