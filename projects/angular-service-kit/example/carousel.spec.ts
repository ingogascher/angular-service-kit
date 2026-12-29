import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { Carousel, CarouselPage } from 'angular-service-kit/organisms/carousel';
import { beforeEach, describe, expect, it } from 'vitest';
import { cdp, page } from 'vitest/browser';
import { press } from './device-keys';

@Component({ selector: 'kit-example-hint', template: '<button type="button">Close</button>' })
class ExampleHint {}

@Component({
  selector: 'kit-example-gallery',
  imports: [Carousel, CarouselPage, MatMenu, MatMenuItem, MatMenuTrigger],
  template: `
    <button type="button" [matMenuTriggerFor]="menu">Menu</button>
    <mat-menu #menu><button mat-menu-item type="button">Point</button></mat-menu>
    <input aria-label="Search" value="abc" />
    <kit-carousel [labels]="labels" [(page)]="shown" [style.margin-block-end.px]="distance">
      @for (name of names(); track name) {
        <kit-carousel-page [style.block-size.px]="height"
          ><button type="button">{{ name }}</button></kit-carousel-page
        >
      }
    </kit-carousel>
    <kit-carousel [labels]="labels" [(page)]="shownBelow">
      <kit-carousel-page>Below 1</kit-carousel-page><kit-carousel-page>Below 2</kit-carousel-page>
    </kit-carousel>
  `,
})
class Gallery {
  readonly labels = { name: 'Pictures', previous: 'Previous', next: 'Next' };
  /** As high as a picture, the second one far below the screen. */
  protected readonly height = 200;
  protected readonly distance = 2000;
  readonly names = signal<readonly string[]>(['One', 'Two', 'Three']);
  readonly shown = signal(0);
  readonly shownBelow = signal(0);
}

const carousel = () => page.getByRole('group', { name: 'Pictures' }).first();
const button = (name: 'Previous' | 'Next') => carousel().getByRole('button', { name });
const strip = () => {
  const found = document.querySelector('kit-carousel .pages');
  if (found === null) {
    throw new Error('there is no strip');
  }
  return found;
};

/** What lies in the frame of the carousel, once it stands still. */
async function namesInFrame(): Promise<string[]> {
  await atRest();
  const frame = strip().getBoundingClientRect();
  return [...strip().querySelectorAll('kit-carousel-page')]
    .filter((element) => {
      const { left, right } = element.getBoundingClientRect();
      return left < frame.right - 1 && right > frame.left + 1;
    })
    .map((element) => element.querySelector('button')?.textContent ?? '');
}

async function atRest(): Promise<void> {
  let [before, still] = [Number.NaN, 0];
  while (still < 10) {
    await new Promise(requestAnimationFrame);
    still = strip().scrollLeft === before ? still + 1 : 0;
    before = strip().scrollLeft;
  }
}

/**
 * A finger that goes to the left and lets go without a stop before: nothing waits for an answer in between. The browser
 * takes the swing from the times given here, so a busy computer does not slow the finger down.
 */
async function swipeLeft(from: { x: number; y: number }, distance: number): Promise<void> {
  const [steps, pause] = [10, 16];
  const start = Date.now();
  const at = (step: number) => (start + step * pause) / 1000;
  const sent = [touch('touchStart', at(0), from)];
  for (let step = 1; step <= steps; step += 1) {
    await new Promise((resolve) => setTimeout(resolve, pause));
    sent.push(touch('touchMove', at(step), { x: from.x - (distance * step) / steps, y: from.y }));
  }
  sent.push(touch('touchEnd', at(steps)));
  await Promise.all(sent);
}

function touch(
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  timestamp: number,
  ...touchPoints: { x: number; y: number }[]
): Promise<unknown> {
  return cdp().send('Input.dispatchTouchEvent', { type, timestamp, touchPoints });
}

function swipeToSecond(): Promise<void> {
  strip().scrollTo({ left: strip().clientWidth, behavior: 'instant' });
  return atRest();
}

async function openGallery(from = 0): Promise<ComponentFixture<Gallery>> {
  const fixture = TestBed.createComponent(Gallery);
  fixture.componentInstance.shown.set(from);
  await fixture.whenStable();
  expect(await namesInFrame(), 'given: the page to begin with').toEqual([
    fixture.componentInstance.names()[from],
  ]);
  return fixture;
}

const setMotion = (value: string) =>
  cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value }],
  });

describe('Carousel', () => {
  beforeEach(async () => {
    await page.viewport(360, 640);
    await setMotion('reduce');
    window.focus();
  });

  it.each<{ from: number; by: string; act: () => Promise<void>; then: number }>([
    { from: 0, by: 'ArrowRight', act: () => press('ArrowRight'), then: 1 },
    { from: 0, by: 'the button Next', act: () => button('Next').click(), then: 1 },
    { from: 1, by: 'ArrowLeft', act: () => press('ArrowLeft'), then: 0 },
    { from: 1, by: 'the button Previous', act: () => button('Previous').click(), then: 0 },
    { from: 2, by: 'ArrowRight', act: () => press('ArrowRight'), then: 2 },
    { from: 0, by: 'ArrowLeft', act: () => press('ArrowLeft'), then: 0 },
    { from: 0, by: 'a swipe', act: () => swipeToSecond(), then: 1 },
  ])('011 TC-001: from page $from, $by shows page $then', async ({ from, act, then }) => {
    // given
    const { componentInstance } = await openGallery(from);

    // when
    await act();

    // then
    expect(await namesInFrame()).toEqual([componentInstance.names()[then]]);
    expect(componentInstance.shown()).toBe(then);
    const isDisabled = (name: 'Previous' | 'Next') =>
      button(name).element().getAttribute('aria-disabled') === 'true';
    expect(isDisabled('Previous')).toBe(then === 0);
    expect(isDisabled('Next')).toBe(then === 2);
  });

  it.each([
    { start: 'the page', y: 40, ways: [0.4, 0.5, 0.6] },
    { start: 'a button', y: 100, ways: [0.4, 0.6] },
  ])('011 TC-001: a finger swipes from $start, one page further', async ({ y, ways }) => {
    for (const way of ways) {
      // given
      const fixture = await openGallery();
      const { right, top } = button('Next').element().getBoundingClientRect();
      const { top: edge } = strip().getBoundingClientRect();
      const from = { x: right - 8, y: y === 100 ? top + 20 : edge + y };

      // when
      await swipeLeft(from, strip().clientWidth * way);

      // then
      await expect.poll(() => fixture.componentInstance.shown()).toBe(1);
      expect(await namesInFrame(), `${String(way)} of the width`).toEqual(['Two']);
      fixture.destroy();
    }
  });

  it('011 TC-001: the button leads to the first page, it keeps the focus', async () => {
    // given
    await openGallery(1);

    // when
    await button('Previous').click();

    // then
    expect(await namesInFrame()).toEqual(['One']);
    await expect.element(button('Previous')).toHaveFocus();
  });

  it.each([
    {
      where: 'with an open menu',
      go: async () => {
        await page.getByRole('button', { name: 'Menu' }).click();
        await expect.element(page.getByRole('menu')).toBeVisible();
      },
    },
    {
      where: 'with an open dialog',
      go: async () => {
        TestBed.inject(MatDialog).open(ExampleHint);
        await expect.element(page.getByRole('dialog')).toBeVisible();
      },
    },
    { where: 'in a text field', go: () => page.getByRole('textbox').click() },
  ])('011 TC-001: ArrowRight $where changes nothing', async ({ go }) => {
    // given
    const { componentInstance } = await openGallery();
    await go();

    // when
    await press('ArrowRight');

    // then
    await atRest();
    expect(componentInstance.shown()).toBe(0);
  });

  it('011 TC-001: of two carousels only the one on the screen turns', async () => {
    // given
    const { componentInstance } = await openGallery();

    // when
    await press('ArrowRight');

    // then
    await atRest();
    expect([componentInstance.shown(), componentInstance.shownBelow()]).toEqual([1, 0]);
  });

  it.each([
    { change: 'a page after it goes', names: ['One', 'Two'], shown: 1, then: 'Two' },
    { change: 'it goes itself', names: ['One', 'Three'], shown: 1, then: 'Three' },
    { change: 'pages come', names: ['One', 'Two', 'Three', 'Four'], shown: 1, then: 'Two' },
    { change: 'one before it goes', names: ['Two', 'Three'], shown: 0, then: 'Two' },
  ])('011 TC-001: page 2 is shown and $change, $then', async ({ names, shown, then }) => {
    // given
    const fixture = await openGallery(1);

    // when
    fixture.componentInstance.names.set(names);
    fixture.componentInstance.shown.set(shown);
    await fixture.whenStable();

    // then
    expect(await namesInFrame()).toEqual([then]);
    expect(fixture.componentInstance.shown()).toBe(shown);
  });

  it('011 TC-001: the phone is turned, the page stays', async () => {
    // given
    const { componentInstance } = await openGallery(1);

    // when
    await page.viewport(640, 360);

    // then
    expect(await namesInFrame()).toEqual(['Two']);
    expect(componentInstance.shown()).toBe(1);
  });

  it('011 TC-001: the page with the focus is left, the focus comes along', async () => {
    // given
    await openGallery();
    await page.getByRole('button', { name: 'One' }).click({ position: { x: 5, y: 5 } });

    // when
    await press('ArrowRight');

    // then
    expect(await namesInFrame()).toEqual(['Two']);
    expect(document.activeElement?.textContent.trim()).toBe('Two');
  });

  it('011 TC-001: nothing of the neighbours can be seen when the width is a fraction of a pixel', async () => {
    // given
    await openGallery();
    strip().setAttribute('style', 'inline-size: 300.4px');

    // when
    await press('ArrowRight');

    // then
    await atRest();
    const frame = strip().getBoundingClientRect();
    const [before, , after] = [...strip().querySelectorAll('kit-carousel-page')].map((element) =>
      element.getBoundingClientRect(),
    );
    expect(before?.right).toBeLessThan(frame.left);
    expect(after?.left).toBeGreaterThan(frame.right);
  });

  it('011 TC-001: the buttons show an arrow', async () => {
    // when
    await openGallery();

    // then
    const arrows = [...document.querySelectorAll('kit-carousel:first-of-type .buttons svg')];
    expect(arrows).toHaveLength(2);
    for (const arrow of arrows) {
      const { width, height } = arrow.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThan(0);
      expect(getComputedStyle(arrow).stroke).not.toBe('none');
    }
  });

  it('011 TC-001: a single page has no buttons and is no stop for the keyboard', async () => {
    // given
    const fixture = await openGallery();

    // when
    fixture.componentInstance.names.set(['One']);
    await fixture.whenStable();

    // then
    expect(document.querySelectorAll('kit-carousel:first-of-type > button')).toHaveLength(0);
    expect(strip().hasAttribute('tabindex')).toBe(false);
  });

  it.each([
    { motion: 'reduce', between: false },
    { motion: 'no-preference', between: true },
  ])('011 TC-002: motion $motion', async ({ motion, between }) => {
    // given
    await setMotion(motion);
    await openGallery();
    const places = new Set<number>();
    strip().addEventListener('scroll', () => places.add(strip().scrollLeft));

    // when
    await press('ArrowRight');

    // then
    expect(await namesInFrame()).toEqual(['Two']);
    const width = strip().clientWidth;
    expect([...places].some((place) => place > 1 && place < width - 1)).toBe(between);
  });

  it('011 TC-002: two quick keys while it glides, the third page', async () => {
    // given
    await setMotion('no-preference');
    const { componentInstance } = await openGallery();

    // when
    await press('ArrowRight');
    await press('ArrowRight');

    // then
    expect(await namesInFrame()).toEqual(['Three']);
    expect(componentInstance.shown()).toBe(2);
  });

  it('011 TC-002: the end of the glide before comes late, the page stays', async () => {
    // given
    await setMotion('no-preference');
    const { componentInstance } = await openGallery();
    const next = document.querySelector<HTMLElement>('kit-carousel .next');
    next?.click();
    next?.click();

    // when
    strip().dispatchEvent(new Event('scrollend'));

    // then
    expect(componentInstance.shown()).toBe(2);
    expect(await namesInFrame()).toEqual(['Three']);
  });

  it('011 TC-002: a button just as the movement before counts as ended, the next page', async () => {
    // given
    await setMotion('no-preference');
    const { componentInstance } = await openGallery();
    const next = document.querySelector<HTMLElement>('kit-carousel .next');
    strip().dispatchEvent(new Event('scroll'));
    const start = performance.now();
    while (performance.now() - start < 150) {
      // Busy, so that what has been due meanwhile comes right after the click.
    }

    // when
    next?.click();

    // then
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(componentInstance.shown()).toBe(1);
    expect(await namesInFrame()).toEqual(['Two']);
  });

  it('011 TC-002: the browser throws it back while it glides, the next page', async () => {
    // given
    await setMotion('no-preference');
    const { componentInstance } = await openGallery();
    document.querySelector<HTMLElement>('kit-carousel .next')?.click();
    await expect.poll(() => strip().scrollLeft, { interval: 5 }).toBeGreaterThan(0);

    // when
    strip().scrollTo({ left: 0, behavior: 'instant' });

    // then
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(componentInstance.shown()).toBe(1);
    expect(await namesInFrame()).toEqual(['Two']);
  });

  it('011 TC-001: a page before goes while it glides to page 3, page 3', async () => {
    // given
    await setMotion('no-preference');
    const fixture = await openGallery();
    fixture.componentInstance.names.set(['One', 'Two', 'Three', 'Four']);
    await fixture.whenStable();
    await press('ArrowRight');
    await press('ArrowRight');

    // when
    fixture.componentInstance.names.set(['One', 'Three', 'Four']);
    fixture.componentInstance.shown.set(1);
    await fixture.whenStable();

    // then
    expect(await namesInFrame()).toEqual(['Three']);
    expect(fixture.componentInstance.shown()).toBe(1);
  });
});
