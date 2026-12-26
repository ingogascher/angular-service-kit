import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AppearanceSwitcher } from './appearance-switcher';

const meta: Meta<AppearanceSwitcher> = {
  title: 'Molecules/Appearance switcher',
  component: AppearanceSwitcher,
};

export default meta;

export const Default: StoryObj<AppearanceSwitcher> = {
  args: {
    labels: { group: 'Appearance', light: 'Light', dark: 'Dark', device: 'Like the device' },
  },
};
