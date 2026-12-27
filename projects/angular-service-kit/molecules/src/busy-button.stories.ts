import type { Meta, StoryObj } from '@storybook/angular-vite';
import { BusyButton } from './busy-button';

const meta: Meta<BusyButton> = {
  title: 'Molecules/Busy button',
  component: BusyButton,
  parameters: { layout: 'padded' },
};

export default meta;

export const Ready: StoryObj<BusyButton> = {
  args: { text: 'Save', busy: false },
};

export const Busy: StoryObj<BusyButton> = {
  args: { text: 'Save', busy: true },
};
