import { describe, expect, it } from 'vitest';
import { navigation, openApp, startPage } from './example-pages';
import { CARLA, ExampleServer } from './example-server';
import { NAVIGATION } from './example-texts';

const FOR_ALL = { text: 'Overview', address: '/' };
const FOR_ADMINS = { text: 'Operations', address: '/operations/', newTab: true, role: 'admin' };

describe('Navigation', () => {
  const links = () =>
    navigation
      .getByRole('link')
      .elements()
      .map((link) => ({
        name: link.getAttribute('aria-label') ?? link.textContent.trim(),
        target: link.getAttribute('target'),
      }));

  it.each([
    {
      name: 'an admin sees every point',
      role: 'admin',
      items: [FOR_ALL, FOR_ADMINS],
      expected: [
        { name: 'Overview', target: null },
        { name: `Operations, ${NAVIGATION.labels.newTab}`, target: '_blank' },
      ],
    },
    {
      name: 'a user does not see the point for admins',
      role: 'user',
      items: [FOR_ALL, FOR_ADMINS],
      expected: [{ name: 'Overview', target: null }],
    },
    {
      name: 'without a point for the role there is no navigation',
      role: 'user',
      items: [FOR_ADMINS],
      expected: [],
    },
  ])('002 TC-037: $name', async ({ role, items, expected }) => {
    // given
    const server = new ExampleServer();
    server.signedIn = { ...CARLA, role };

    // when
    openApp(server, '/', items);

    // then
    await expect.element(startPage).toBeVisible();
    expect(links()).toEqual(expected);
    expect(navigation.elements()).toHaveLength(expected.length > 0 ? 1 : 0);
  });
});
