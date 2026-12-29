import { Component, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { NavigationBar } from 'angular-service-kit/organisms';
import { SnapItem, SnapList } from 'angular-service-kit/organisms/snap-list';
import { AppShell } from 'angular-service-kit/templates';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, page } from 'vitest/browser';
import { press } from './device-keys';
import { NAVIGATION } from './example-texts';
import { storySession } from './story-session';

/** Something in an entry, higher or lower than the page. */
interface Entry {
  readonly name: string;
  /** The height of its content in heights of the list. */
  readonly height: number;
  /** The margin above its content. */
  readonly margin?: number;
}

const LOW = 0.2;
const TALL = 1.5;

@Component({ selector: 'kit-example-dialog', template: '<button type="button">Close</button>' })
class ExampleDialog {}

@Component({
  selector: 'kit-example-entry',
  template: `
    <div
      [style.block-size.px]="entry().height * pageHeight()"
      [style.margin-block-start.px]="entry().margin ?? 0"
    >
      <button type="button">{{ entry().name }}</button>
    </div>
  `,
})
class ExampleEntry {
  readonly entry = input.required<Entry>();
  readonly pageHeight = input.required<number>();
}

@Component({
  selector: 'kit-example-snap-page',
  imports: [
    AppShell,
    ExampleEntry,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    NavigationBar,
    SnapItem,
    SnapList,
  ],
  template: `
    <kit-app-shell>
      <span kitAppName>Name</span>
      <button kitAppActions type="button" [matMenuTriggerFor]="menu">Menu</button>
      <mat-menu #menu><button mat-menu-item type="button">Point</button></mat-menu>
      @if (withNavigation()) {
        <kit-navigation-bar kitAppNavigation [items]="items" [labels]="navigation" />
      }
      <kit-snap-list (shown)="shown.set($event)" (moving)="movements.push($event)">
        @for (entry of entries(); track entry.name) {
          <kit-snap-item>
            <kit-example-entry [entry]="entry" [pageHeight]="pageHeight()" />
          </kit-snap-item>
        }
      </kit-snap-list>
    </kit-app-shell>
  `,
})
class SnapPage {
  protected readonly items = NAVIGATION.items;
  protected readonly navigation = NAVIGATION.labels;
  readonly entries = signal<readonly Entry[]>([]);
  readonly withNavigation = signal(false);
  readonly movements: boolean[] = [];
  readonly shown = signal<number | undefined>(undefined);
  /** The height the list should have; the test measures it. */
  readonly pageHeight = signal(0);
}

const PHONE = { width: 360, height: 640 };

const list = () => found('kit-snap-list');
const entryNumber = (number: number) => found(`kit-snap-item:nth-of-type(${String(number)})`);
/** How far the beginning of an entry lies below the beginning of the list. */
const offsetOf = (number: number) =>
  Math.round(entryNumber(number).getBoundingClientRect().top - list().getBoundingClientRect().top);

function found(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`there is no ${selector}`);
  }
  return element;
}

async function openPage(
  heights: readonly number[],
  withNavigation = false,
  margin = 0,
): Promise<ComponentFixture<SnapPage>> {
  TestBed.configureTestingModule(storySession());
  const fixture = TestBed.createComponent(SnapPage);
  fixture.componentInstance.entries.set(named(heights).map((entry) => ({ ...entry, margin })));
  fixture.componentInstance.withNavigation.set(withNavigation);
  await fixture.whenStable();
  fixture.componentInstance.pageHeight.set(
    PHONE.height - found('mat-toolbar').getBoundingClientRect().height,
  );
  await fixture.whenStable();
  if (heights.length > 1) {
    expect(list().scrollHeight, 'given: the list scrolls').toBeGreaterThan(list().clientHeight);
  }
  return fixture;
}

const named = (heights: readonly number[]): Entry[] =>
  heights.map((height, index) => ({ name: `Entry ${String(index + 1)}`, height }));

/** Shows a place without a key, as a swipe would. */
async function swipeTo(place: number): Promise<void> {
  list().scrollTo({ top: place, behavior: 'instant' });
  await atRest();
  expect(list().scrollTop, 'given: the place is shown').toBeCloseTo(place, 0);
}

/** Until the list stands still for several frames. */
async function atRest(): Promise<void> {
  let [before, still] = [Number.NaN, 0];
  while (still < 10) {
    await new Promise(requestAnimationFrame);
    still = list().scrollTop === before ? still + 1 : 0;
    before = list().scrollTop;
  }
}

/** The browser may lay out the page at any time, also while entries come and go. */
function layOutAfterEveryEntry(): void {
  const watched = list();
  const insertBefore = watched.insertBefore.bind(watched);
  watched.insertBefore = (node, child) => {
    const inserted = insertBefore(node, child);
    expect(watched.scrollTop).toBeGreaterThanOrEqual(0);
    return inserted;
  };
}

/** As after a click on plain text: keys arrive at the page itself. */
async function userLosesFocus(): Promise<void> {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  await expect.poll(() => document.activeElement).toBe(document.body);
}

async function setMotion(value: 'reduce' | 'no-preference'): Promise<void> {
  await cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value }],
  });
}

@Component({
  imports: [SnapItem, SnapList],
  template: `
    <kit-snap-list>
      @for (name of names(); track name) {
        <kit-snap-item
          ><p>{{ name }}</p></kit-snap-item
        >
      }
      @if (waiting()) {
        <kit-snap-item><button type="button">Again</button></kit-snap-item>
      }
    </kit-snap-list>
  `,
})
class WaitingPage {
  readonly names = signal<readonly string[]>([]);
  readonly waiting = signal(true);
}

describe('SnapList', () => {
  beforeEach(async () => {
    await page.viewport(PHONE.width, PHONE.height);
    await setMotion('reduce');
    // The page of the test lies in a frame: keys reach it as they reach an open tab.
    window.focus();
  });

  it.each([
    { width: PHONE.width, content: 'low', height: LOW, margin: 0, inLists: 1 },
    { width: 1024, content: 'low', height: LOW, margin: 0, inLists: 1 },
    {
      width: PHONE.width,
      content: 'one and a half times the page',
      height: TALL,
      margin: 0,
      inLists: TALL,
    },
    {
      width: PHONE.width,
      content: 'low with a margin of its own',
      height: LOW,
      margin: 20,
      inLists: 1,
    },
  ])(
    '053 TC-009 (replaces 007 TC-003): $width px, content $content',
    async ({ width, height, margin, inLists }) => {
      // given
      await page.viewport(width, PHONE.height);

      // when
      await openPage([height, LOW], true, margin);

      // then
      const place = list().getBoundingClientRect();
      const [navigation] = page.getByRole('navigation').elements();
      expect(navigation !== undefined).toBe(width === 1024);
      expect(place.left).toBeCloseTo(navigation?.getBoundingClientRect().right ?? 0, 0);
      expect(place.right).toBeCloseTo(width, 0);
      expect(place.top).toBeCloseTo(found('mat-toolbar').getBoundingClientRect().bottom, 0);
      expect(place.bottom).toBeCloseTo(PHONE.height, 0);
      const entry = entryNumber(1).getBoundingClientRect();
      expect(entry.top).toBeCloseTo(place.top, 0);
      expect(entry.height).toBeCloseTo(place.height * inLists, 0);
      const content = found('kit-example-entry div').getBoundingClientRect();
      expect(content.top).toBeCloseTo(entry.top + margin, 0);
      expect(document.documentElement.scrollHeight).toBe(PHONE.height);
    },
  );

  /** Three entries, the second is one and a half pages high: places in heights of the list. */
  it.each([
    { from: 'first', at: 0, key: 'ArrowDown', then: 'the beginning of the second', place: 1 },
    { from: 'end of the second', at: 1.5, key: 'ArrowDown', then: 'the third', place: 2.5 },
    { from: 'third', at: 2.5, key: 'ArrowDown', then: 'the third', place: 2.5 },
    { from: 'beginning of the second', at: 1, key: 'ArrowUp', then: 'the first', place: 0 },
    { from: 'first', at: 0, key: 'ArrowUp', then: 'the first', place: 0 },
  ] as const)('007 TC-004: $from, $key shows $then', async ({ at, key, place }) => {
    // given
    await openPage([LOW, TALL, LOW]);
    const height = list().clientHeight;
    await swipeTo(at * height);

    // when
    await press(key);

    // then
    await atRest();
    expect(list().scrollTop / height).toBeCloseTo(place, 1);
  });

  it('007 TC-004: beginning of the second, ArrowDown shows more of the second', async () => {
    // given
    await openPage([LOW, TALL, LOW]);
    const height = list().clientHeight;
    await swipeTo(height);

    // when
    await press('ArrowDown');

    // then
    await atRest();
    expect(list().scrollTop / height).toBeGreaterThan(1.1);
    expect(list().scrollTop / height).toBeLessThanOrEqual(1.51);
  });

  it.each([
    {
      open: 'menu',
      opening: async () => {
        await page.getByRole('button', { name: 'Menu' }).click();
        await expect.element(page.getByRole('menu')).toBeVisible();
      },
    },
    {
      open: 'dialog',
      opening: async () => {
        TestBed.inject(MatDialog).open(ExampleDialog);
        await expect.element(page.getByRole('dialog')).toBeVisible();
      },
    },
    {
      open: 'alert',
      opening: async () => {
        TestBed.inject(MatDialog).open(ExampleDialog, { role: 'alertdialog' });
        await expect.element(page.getByRole('alertdialog')).toBeVisible();
      },
    },
    {
      open: 'dialog that lost the focus',
      opening: async () => {
        TestBed.inject(MatDialog).open(ExampleDialog);
        const close = page.getByRole('button', { name: 'Close' });
        await expect.element(close).toHaveFocus();
        await userLosesFocus();
      },
    },
  ])('007 TC-004: first with an open $open, ArrowDown shows the first', async ({ opening }) => {
    // given
    await openPage([LOW, TALL, LOW]);
    await opening();

    // when
    await press('ArrowDown');

    // then
    await atRest();
    expect(list().scrollTop).toBe(0);
  });

  it('007 TC-004: focus in a box that scrolls itself, ArrowDown scrolls the box', async () => {
    // given
    await openPage([LOW, LOW]);
    const box = document.createElement('div');
    box.tabIndex = 0;
    box.style.cssText = 'overflow: auto; block-size: 6rem';
    box.append(document.createElement('div'));
    box.querySelector('div')?.style.setProperty('block-size', '40rem');
    entryNumber(1).append(box);
    box.focus();

    // when
    await press('ArrowDown');

    // then
    await vi.waitFor(() => {
      expect(box.scrollTop).toBeGreaterThan(0);
    });
    expect(list().scrollTop).toBe(0);
  });

  it('007 TC-005: a swipe broken off halfway, the first entry is the one shown', async () => {
    // given: held on the border of two entries, where a finger holds back the snapping
    const { componentInstance } = await openPage([LOW, LOW]);
    list().style.scrollSnapType = 'none';
    await swipeTo(list().clientHeight / 2);

    // when
    await swipeTo(0);

    // then
    expect(componentInstance.shown()).toBe(0);
  });

  it('007 TC-005: a finger moves the list and holds it, it moves until the finger is gone', async () => {
    // given
    const { componentInstance } = await openPage([LOW, LOW]);
    const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
      cdp().send('Input.dispatchTouchEvent', {
        type,
        touchPoints: y === undefined ? [] : [{ x: 100, y }],
      });

    // when
    await finger('touchStart', 400);
    await finger('touchMove', 300);
    await finger('touchMove', 150);
    await atRest();
    await new Promise((resolve) => setTimeout(resolve, 300));
    const whileHeld = [...componentInstance.movements];
    await finger('touchEnd');

    // then
    expect(whileHeld).toEqual([true]);
    await expect.poll(() => componentInstance.movements).toEqual([true, false]);
  });

  it.each([
    {
      change: 'the phone is turned',
      apply: async () => {
        await page.viewport(PHONE.height, PHONE.width);
      },
    },
    {
      change: 'three entries come at the end',
      apply: async (fixture: ComponentFixture<SnapPage>) => {
        fixture.componentInstance.entries.set(named(Array.from({ length: 8 }, () => LOW)));
        await fixture.whenStable();
      },
    },
  ])('007 TC-005: $change, the third entry stays', async ({ apply }) => {
    // given
    const fixture = await openPage([LOW, LOW, LOW, LOW, LOW]);
    await swipeTo(2 * list().clientHeight);
    await vi.waitFor(() => {
      expect(fixture.componentInstance.shown()).toBe(2);
    });

    // when
    await apply(fixture);

    // then
    await atRest();
    expect(offsetOf(3)).toBe(0);
    expect(entryNumber(3).getBoundingClientRect().height).toBeCloseTo(list().clientHeight, 0);
    expect(fixture.componentInstance.shown()).toBe(2);
  });

  it('007 TC-005: the phone is turned while the list glides, the entry shown stays', async () => {
    // given
    await setMotion('no-preference');
    const { componentInstance } = await openPage(Array.from({ length: 30 }, () => LOW));
    await swipeTo(19 * list().clientHeight);
    await press('ArrowDown');
    await vi.waitFor(() => {
      expect(componentInstance.shown()).toBe(20);
    });

    // when
    await page.viewport(PHONE.height, PHONE.width);

    // then
    await atRest();
    expect(offsetOf(21)).toBe(0);
    expect(componentInstance.shown()).toBe(20);
  });

  it('007 TC-004: a key leads away from the entry with the focus, the focus comes along', async () => {
    // given
    await openPage([LOW, LOW, LOW]);
    entryNumber(1).querySelector('button')?.focus();

    // when
    await press('ArrowDown');

    // then
    await expect.poll(() => entryNumber(2).contains(document.activeElement)).toBe(true);
    await atRest();
    expect(offsetOf(2)).toBe(0);
  });

  it.each([
    { focus: 'in the entry that goes', inEntry: true },
    { focus: 'nowhere', inEntry: false },
  ])('008 TC-006: an entry is replaced, the focus is $focus', async ({ inEntry }) => {
    // given
    const fixture = await openPage([LOW, LOW, LOW]);
    await swipeTo(2 * list().clientHeight);
    if (inEntry) {
      entryNumber(3).querySelector('button')?.focus();
    }
    const others = named([LOW, LOW]);
    const added = ['New', 'Next'].map((name) => ({ name, height: LOW }));

    // when
    fixture.componentInstance.entries.set([...others, ...added]);
    await fixture.whenStable();

    // then
    await atRest();
    expect(offsetOf(3)).toBe(0);
    expect(document.activeElement).toBe(inEntry ? entryNumber(3) : document.body);
  });

  it.each([
    { before: [], then: 1 },
    { before: ['One', 'Two'], then: 3 },
  ])('008 TC-006: entries take the place of the last one, after $before', async (example) => {
    // given
    const fixture = TestBed.createComponent(WaitingPage);
    list().style.blockSize = '20rem';
    fixture.componentInstance.names.set(example.before);
    await fixture.whenStable();
    const again = page.getByRole('button', { name: 'Again' }).element();
    again.scrollIntoView({ behavior: 'instant' });
    if (again instanceof HTMLElement) {
      again.focus();
    }
    await atRest();

    // when
    layOutAfterEveryEntry();
    fixture.componentInstance.names.set([...example.before, 'New', 'Next', 'Last']);
    fixture.componentInstance.waiting.set(false);
    await fixture.whenStable();

    // then
    await atRest();
    expect(offsetOf(example.then)).toBe(0);
  });

  it('007 TC-004: a key with the focus outside of the list, the focus stays', async () => {
    // given
    await openPage([LOW, LOW]);
    const menu = page.getByRole('button', { name: 'Menu' }).element();
    if (menu instanceof HTMLElement) {
      menu.focus();
    }

    // when
    await press('ArrowDown');

    // then
    await atRest();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(document.activeElement).toBe(menu);
  });

  it.each([
    { motion: 'reduce', between: false },
    { motion: 'no-preference', between: true },
  ] as const)('007 TC-006: motion $motion', async ({ motion, between }) => {
    // given
    await setMotion(motion);
    await openPage([LOW, LOW]);
    const places = new Set<number>();
    list().addEventListener('scroll', () => places.add(list().scrollTop));

    // when
    await press('ArrowDown');

    // then
    await atRest();
    const height = list().clientHeight;
    expect(list().scrollTop).toBeCloseTo(height, 0);
    expect([...places].some((place) => place > 1 && place < height - 1)).toBe(between);
  });

  it('007 TC-006: down and at once up, the first entry', async () => {
    // given
    await setMotion('no-preference');
    await openPage([LOW, LOW]);
    const key = (name: string) => new KeyboardEvent('keydown', { key: name, bubbles: true });

    // when: both before the list has moved
    document.body.dispatchEvent(key('ArrowDown'));
    document.body.dispatchEvent(key('ArrowUp'));

    // then
    await atRest();
    expect(list().scrollTop).toBe(0);
  });

  it('007 TC-006: two quick keys while it glides, the third entry', async () => {
    // given
    await setMotion('no-preference');
    await openPage([LOW, LOW, LOW, LOW]);

    // when
    await press('ArrowDown');
    await press('ArrowDown');

    // then
    await atRest();
    expect(offsetOf(3)).toBe(0);
  });
});
