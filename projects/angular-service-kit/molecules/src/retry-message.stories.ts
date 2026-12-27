import type { Meta, StoryObj } from '@storybook/angular-vite';
import { RetryMessage } from './retry-message';

const meta: Meta<RetryMessage> = {
  title: 'Molecules/Retry message',
  component: RetryMessage,
  parameters: { layout: 'padded' },
};

export default meta;

export const Default: StoryObj<RetryMessage> = {
  args: { labels: { message: 'The server does not answer.', retry: 'Try again' } },
};
