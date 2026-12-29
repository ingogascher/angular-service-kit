import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { type ExampleAnswer, ExampleServer, UNAVAILABLE } from '../../example/example-server';
import { ACCOUNTS, ROLES } from '../../example/example-texts';
import { storyAccounts } from '../../example/story-accounts';
import { AccountManager } from './account-manager';

const LIST = 'GET /auth/users';

const meta: Meta<AccountManager> = {
  title: 'Organisms/Account manager',
  component: AccountManager,
  parameters: { layout: 'padded' },
  args: { labels: ACCOUNTS, roles: ROLES },
};

export default meta;

type Story = StoryObj<AccountManager>;

function serverWith(answer: ExampleAnswer) {
  const server = new ExampleServer();
  server.answers.set(LIST, answer);
  return applicationConfig(storyAccounts(server));
}

export const Default: Story = { decorators: [applicationConfig(storyAccounts())] };

export const MenuOfAnAccount: Story = {
  decorators: [applicationConfig(storyAccounts())],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: ACCOUNTS.menu('carla') }));
  },
};

export const Loading: Story = {
  decorators: [serverWith({ status: 200, after: new Promise(() => undefined) })],
};

export const NotAvailable: Story = { decorators: [serverWith(UNAVAILABLE)] };
