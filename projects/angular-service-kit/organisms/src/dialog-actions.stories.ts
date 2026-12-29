import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DialogActions } from './dialog-actions';

const meta: Meta<DialogActions> = {
  title: 'Organisms/Dialog actions',
  component: DialogActions,
  parameters: { layout: 'padded' },
};

export default meta;

export const Ready: StoryObj<DialogActions> = {
  args: { cancel: 'Cancel', text: 'Save', busy: false },
};

export const Locked: StoryObj<DialogActions> = {
  args: { cancel: 'Cancel', text: 'Save', busy: false, disabled: true },
};
