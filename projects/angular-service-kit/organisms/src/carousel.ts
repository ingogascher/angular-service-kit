import {
  afterRenderEffect,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  DOCUMENT,
  type ElementRef,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { MatMiniFabButton } from '@angular/material/button';
import { focusEntry, glideOf, isMeantForOthers } from './arrow-keys';
import { CarouselPage } from './carousel-page';

export { CarouselPage } from './carousel-page';

/** How long it has to stand still to have arrived; for browsers without `scrollend`. */
const REST_MS = 100;
/** Within this time a glide has begun, also on a slow device. */
const START_MS = 500;
const STEPS = new Map<string, Step>([
  ['ArrowLeft', -1],
  ['ArrowRight', 1],
]);

type Step = -1 | 1;

/** The texts of the carousel in the language of the app. */
export interface CarouselLabels {
  /** What is in it. */
  readonly name: string;
  readonly previous: string;
  readonly next: string;
}

/**
 * Pages (`kit-carousel-page`) side by side, one at a time, from left to right. Swiping is the browser's own; the buttons do
 * the same, and so do the arrow keys, without a click before, while the carousel is on the screen.
 */
@Component({
  selector: 'kit-carousel',
  imports: [MatMiniFabButton],
  templateUrl: './carousel.html',
  styleUrls: ['../../molecules/src/line-icon.css', './carousel.css'],
  host: {
    '[attr.role]': "count() > 1 ? 'group' : null",
    '[attr.aria-label]': 'count() > 1 ? labels().name : null',
    '(document:keydown)': 'turnWithKey($event)',
  },
})
export class Carousel {
  readonly labels = input.required<CarouselLabels>();
  /** The page that is shown, counted from 0. When pages come or go, the app says which one it is now. */
  readonly page = model(0);

  private readonly pages = contentChildren(CarouselPage);
  protected readonly count = computed(() => this.pages().length);
  private readonly strip = viewChild.required<ElementRef<HTMLElement>>('strip');
  private readonly document = inject(DOCUMENT);
  /** On the way to a page that a key or button asked for: the places in between do not count. */
  private gliding = false;
  /** A finger lies on it. What the app changes then would make the browser snap, and its swing goes one page too far. */
  private held = false;
  /** From the first touch until it rests: the page shown may not be the one in sight yet. */
  private swiping = false;
  private placed: readonly CarouselPage[] = [];
  private rest: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    afterRenderEffect(() => {
      const shown = this.pages()[this.page()];
      this.takeFocusAlong(shown);
      for (const page of this.pages()) {
        page.shown.set(page === shown);
      }
      this.stopWhenPagesChange();
      this.stayAtShown();
    });
    const size = new ResizeObserver(() => {
      this.gliding = false;
      this.stayAtShown();
    });
    afterRenderEffect(() => {
      size.observe(this.strip().nativeElement);
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.rest);
      size.disconnect();
    });
  }

  protected turnWithKey(event: KeyboardEvent): void {
    const step = STEPS.get(event.key);
    const strip = this.strip().nativeElement;
    if (step === undefined || !this.isOnScreen() || isMeantForOthers(event, strip)) {
      return;
    }
    event.preventDefault();
    this.turn(step);
  }

  protected turn(step: Step): void {
    const next = this.page() + step;
    if (this.pages()[next] === undefined) {
      return;
    }
    this.gliding = true;
    this.restAfter(START_MS); // the one of the movement before would report the page that is left
    this.page.set(next);
    this.scrollTo(next, glideOf(this.document));
  }

  protected move(): void {
    this.restAfter(REST_MS);
  }

  /** The end of a glide that another key cut short comes late, on the way of the next one. */
  protected arrive(): void {
    if (!this.gliding || Math.abs(this.distanceTo(this.page())) < 1) {
      this.comeToRest();
    }
  }

  private comeToRest(): void {
    clearTimeout(this.rest);
    if (this.held) {
      return;
    }
    const thrownBack = this.gliding && Math.abs(this.distanceTo(this.page())) >= 1;
    this.gliding = false;
    this.swiping = false;
    if (thrownBack) {
      // The browser snaps to the page that is left when something changes size on the way, such as a picture that arrives.
      this.scrollTo(this.page(), 'instant');
    } else {
      this.reportSwiped();
    }
  }

  protected hold({ touches }: TouchEvent): void {
    this.held = touches.length > 0;
    this.swiping = true;
    if (!this.held) {
      this.move();
    }
  }

  /** A finger takes over. */
  protected interrupt(): void {
    this.gliding = false;
  }

  /** From the page that is left, which nobody can operate any more, to the one that is shown. */
  private takeFocusAlong(shown: CarouselPage | undefined): void {
    const { activeElement } = this.document;
    const focused = this.pages().find(({ element }) => element.contains(activeElement));
    if (shown !== undefined && focused !== undefined && focused !== shown) {
      shown.element.inert = false; // the binding follows only with the next check
      focusEntry(shown.element);
    }
  }

  private restAfter(milliseconds: number): void {
    clearTimeout(this.rest);
    this.rest = setTimeout(() => {
      this.comeToRest();
    }, milliseconds);
  }

  private reportSwiped(): void {
    const distances = this.pages().map((_, place) => Math.abs(this.distanceTo(place)));
    const nearest = distances.indexOf(Math.min(...distances));
    if (!this.gliding && nearest !== -1) {
      this.page.set(nearest);
    }
  }

  /** The way leads to a place, where another page may lie now. */
  private stopWhenPagesChange(): void {
    if (this.gliding && this.placed !== this.pages()) {
      this.gliding = false;
      this.scrollTo(this.page(), 'instant');
    }
    this.placed = this.pages();
  }

  /** After pages came or went, or the size changed, the page shown lies elsewhere. */
  private stayAtShown(): void {
    const width = this.strip().nativeElement.clientWidth;
    if (!this.gliding && !this.swiping && Math.abs(this.distanceTo(this.page())) > width / 2) {
      this.scrollTo(this.page(), 'instant');
    }
  }

  private scrollTo(place: number, behavior: ScrollBehavior): void {
    const strip = this.strip().nativeElement;
    strip.scrollTo({ left: strip.scrollLeft + this.distanceTo(place), behavior });
  }

  private distanceTo(place: number): number {
    const page = this.pages()[place]?.element.getBoundingClientRect();
    return page === undefined
      ? 0
      : page.left - this.strip().nativeElement.getBoundingClientRect().left;
  }

  private isOnScreen(): boolean {
    const { top, height } = this.strip().nativeElement.getBoundingClientRect();
    const middle = top + height / 2;
    return middle > 0 && middle < (this.document.defaultView?.innerHeight ?? 0);
  }
}
