import type { NavigationItem } from 'angular-service-kit/organisms';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { press } from './device-keys';
import { header, longPage, navigation, openApp, openNavigation, secondPage } from './example-pages';
import { CARLA, ExampleServer } from './example-server';
import { NAVIGATION, OPERATIONS, OVERVIEW } from './example-texts';

const SECOND = { text: 'Second', address: '/second', icon: 'M5 4h14v16H5z' };
/** Its address lies below the one of `SECOND`. */
const BELOW = { ...SECOND, text: 'Below', address: '/second/long' };
/** A page of its own, and further ones below the address of `SECOND`. */
const WITH_MORE = { ...OVERVIEW, text: 'With more', alsoAt: ['/second/more'] };
/** From this width on the navigation stands beside the page. */
const WIDE = 840;
const HEIGHT = 700;
const PHONE = 360;

/** Also while the open navigation lies above it, which hides it from screen readers. */
const startPage = page.getByRole('heading', { name: 'Start page', includeHidden: true });
/** One that opens in a new tab says so after its name. */
const point = (text: string) =>
  navigation.getByRole('link', {
    name: text === OPERATIONS.text ? `${text}, ${NAVIGATION.labels.newTab}` : text,
    exact: true,
  });
const backgroundOf = (element: Element) => getComputedStyle(element).backgroundColor;
const placeOf = (element: Element) => element.getBoundingClientRect();

/** An admin opens a page of the app with two points for everybody and one for admins. */
async function openAsAdmin(
  width: number,
  address = '/',
  items: readonly NavigationItem[] = [OVERVIEW, SECOND, OPERATIONS],
): Promise<void> {
  await page.viewport(width, HEIGHT);
  const server = new ExampleServer();
  server.signedIn = { ...CARLA, role: 'admin' };
  openApp(server, address, items);
}

describe('AppShell', () => {
  it('053 TC-001: 839 px, a menu button and no navigation to be seen', async () => {
    // when
    await openAsAdmin(WIDE - 1);

    // then
    await expect.element(startPage).toBeVisible();
    await expect.element(openNavigation).toBeVisible();
    expect(navigation.elements()).toHaveLength(0);
  });

  it('053 TC-001: 840 px, the navigation left of the page and no menu button', async () => {
    // when
    await openAsAdmin(WIDE);

    // then
    await expect.element(startPage).toBeVisible();
    await expect.element(navigation).toBeVisible();
    expect(openNavigation.elements()).toHaveLength(0);
    const bar = placeOf(navigation.element());
    expect(bar.left).toBe(0);
    expect(bar.right).toBeLessThanOrEqual(placeOf(page.getByRole('main').element()).left);
    for (const { text } of [OVERVIEW, SECOND, OPERATIONS]) {
      await expect.element(point(text)).toHaveTextContent(text);
      expect(point(text).element().querySelector('svg')).toBeVisible();
    }
    const [first, second, forAdmins] = [OVERVIEW, SECOND, OPERATIONS].map(({ text }) =>
      placeOf(point(text).element()),
    );
    expect(second?.top).toBeGreaterThanOrEqual(first?.bottom ?? Number.NaN);
    expect(forAdmins?.top).toBeGreaterThan((second?.bottom ?? Number.NaN) + 100);
    expect(forAdmins?.bottom).toBeGreaterThan(HEIGHT - 50);
  });

  it('053 TC-002: closed, the menu button opens it above the page', async () => {
    // given
    await openAsAdmin(PHONE);
    await expect.element(startPage).toBeVisible();
    const before = placeOf(startPage.element());

    // when
    await openNavigation.click();

    // then
    await expect.element(point(OVERVIEW.text)).toBeVisible();
    expect(placeOf(startPage.element())).toEqual(before);
    const { left, top } = placeOf(startPage.element());
    expect(navigation.element().contains(document.elementFromPoint(left + 1, top + 1))).toBe(true);
  });

  it.each([
    {
      action: 'a point chosen',
      act: () => point(SECOND.text).click(),
      shown: secondPage,
    },
    {
      action: 'the point of the page shown chosen',
      act: () => point(OVERVIEW.text).click(),
      shown: startPage,
    },
    {
      action: 'a tap beside it',
      act: () =>
        page
          .elementLocator(document.documentElement)
          .click({ position: { x: PHONE - 5, y: HEIGHT / 2 }, force: true }),
      shown: startPage,
    },
    {
      action: 'Escape',
      act: () => press('Escape'),
      shown: startPage,
    },
  ])('053 TC-002: open, $action closes it', async ({ act, shown }) => {
    // given
    await openAsAdmin(PHONE);
    await openNavigation.click();
    await expect.element(navigation).toBeVisible();

    // when
    await act();

    // then
    await expect.element(shown).toBeVisible();
    await expect.poll(() => navigation.elements()).toHaveLength(0);
  });

  it.each([
    { width: WIDE - 1, shown: 'header with menu button', inView: [header, openNavigation] },
    { width: WIDE, shown: 'header and navigation', inView: [header, navigation] },
  ])('053 TC-008: $width px, scrolled to the middle, $shown', async ({ width, inView }) => {
    // given
    await openAsAdmin(width, '/long');
    await expect.element(longPage).toBeVisible();

    // when
    window.scrollTo({ top: HEIGHT, behavior: 'instant' });

    // then
    await expect.element(longPage).not.toBeInViewport();
    for (const element of inView) {
      await expect.element(element).toBeInViewport({ ratio: 1 });
    }
  });

  it.each([
    { shown: 'the page of the upper point', address: '/second', expected: SECOND.text },
    { shown: 'the page of the point below it', address: '/second/long', expected: BELOW.text },
    {
      shown: 'a page below a further address',
      address: '/second/more/long',
      expected: WITH_MORE.text,
    },
  ])('053 TC-012: $shown, "$expected" stands out', async ({ address, expected }) => {
    // given
    // The tests run without the colours of a theme; this is the one behind a point that stands out.
    document.documentElement.style.setProperty('--mat-sys-secondary-container', 'yellow');

    // when
    await openAsAdmin(WIDE, address, [SECOND, BELOW, WITH_MORE]);

    // then
    await expect.element(point(expected)).toHaveAttribute('aria-current', 'page');
    const points = navigation.getByRole('link').elements();
    expect(points).toHaveLength(3);
    const others = points.filter((link) => link !== point(expected).element());
    for (const other of others) {
      expect(other).not.toHaveAttribute('aria-current');
      expect(backgroundOf(other)).not.toBe(backgroundOf(point(expected).element()));
    }
  });
});
