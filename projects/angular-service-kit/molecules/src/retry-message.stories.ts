import type { Meta, StoryObj } from '@storybook/angular-vite';
import { RETRY } from '../../example/example-texts';
import { RetryMessage } from './retry-message';

const meta: Meta<RetryMessage> = {
  title: 'Molecules/Retry message',
  component: RetryMessage,
  parameters: { layout: 'padded' },
};

export default meta;

export const Default: StoryObj<RetryMessage> = {
  args: { labels: RETRY },
};

export const Hint: StoryObj<RetryMessage> = {
  args: { labels: { ...RETRY, message: 'There is nothing new at the moment.' }, tone: 'hint' },
};
