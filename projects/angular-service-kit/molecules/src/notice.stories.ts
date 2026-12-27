import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Notice } from './notice';

const meta: Meta<Notice> = {
  title: 'Molecules/Notice',
  component: Notice,
  parameters: { layout: 'padded' },
};

export default meta;

export const Problem: StoryObj<Notice> = {
  args: { text: 'That does not work at the moment.', tone: 'error' },
};

export const Hint: StoryObj<Notice> = {
  args: { text: 'Please sign in again.', tone: 'hint' },
};
