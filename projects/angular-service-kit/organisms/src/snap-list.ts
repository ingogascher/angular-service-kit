import {
  afterRenderEffect,
  Component,
  contentChildren,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  output,
} from '@angular/core';
import { SnapItem } from './snap-item';

export { SnapItem } from './snap-item';

/** How far a key moves within an entry that is higher than the list, in heights of the list. */
const STEP = 0.8;
/** Places are fractions of a pixel. */
const TOLERANCE = 1;
/** What uses the arrow keys itself. */
const OWN_KEYS =
  'input, textarea, select, video, audio, dialog, [contenteditable], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [role="radiogroup"], [role="slider"]';

/**
 * Entries (`kit-snap-item`) that fill the page of the app shell one at a time and snap into place. Swiping and the mouse
 * wheel are the browser's own; the arrow keys work without a click before. An entry may be higher than the page.
 */
@Component({
  selector: 'kit-snap-list',
  template: '<ng-content />',
  styleUrl: './snap-list.css',
  host: {
    '(document:keydown)': 'moveWithKey($event)',
    '(scrollend)': 'arrived()',
    '(pointerdown)': 'arrived()',
    '(wheel)': 'arrived()',
  },
})
export class SnapList {
  /** The place of the entry in the middle of the list, counted from 0: at the start and whenever it changes. */
  readonly shown = output<number>();

  private readonly items = contentChildren(SnapItem);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly window = inject(DOCUMENT).defaultView;
  private shownElement: Element | undefined;
  /** Where the list glides to; the next key goes on from there. */
  private destination: number | undefined;

  constructor() {
    const observer = new IntersectionObserver(
      (entries) => {
        this.report(entries);
      },
      // Only the line in the middle of the list.
      { root: this.element, rootMargin: '-50% 0px' },
    );
    afterRenderEffect(() => {
      for (const { element } of this.items()) {
        observer.observe(element); // does nothing for one it already observes
      }
    });
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
    });
  }

  protected moveWithKey(event: KeyboardEvent): void {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key) || isMeantForOthers(event)) {
      return;
    }
    event.preventDefault();
    // A key held down goes on from entry to entry, not past them.
    if (!event.repeat || this.destination === undefined) {
      this.move(event.key === 'ArrowDown');
    }
  }

  protected arrived(): void {
    this.destination = undefined;
  }

  private move(down: boolean): void {
    const from = this.destination ?? this.element.scrollTop;
    const to = down ? this.placeBelow(from) : this.placeAbove(from);
    if (to === undefined) {
      return;
    }
    // Already there, no `scrollend` will follow.
    this.destination = Math.abs(to - this.element.scrollTop) < TOLERANCE ? undefined : to;
    this.element.scrollTo({ top: to, behavior: this.prefersNoMotion() ? 'instant' : 'smooth' });
  }

  /** The rest of the entry shown at this place, or the beginning of the next one. */
  private placeBelow(from: number): number | undefined {
    const height = this.element.clientHeight;
    const places = this.places();
    const current = places.filter(({ top }) => top <= from + TOLERANCE).at(-1);
    if (current !== undefined && current.bottom > from + height + TOLERANCE) {
      return Math.min(from + STEP * height, current.bottom - height);
    }
    return places.find(({ top }) => top > from + TOLERANCE)?.top;
  }

  /** The part above in the entry shown at this place, or the end of the one before. */
  private placeAbove(from: number): number | undefined {
    const height = this.element.clientHeight;
    const above = this.places()
      .filter(({ top }) => top < from - TOLERANCE)
      .at(-1);
    if (above === undefined) {
      return undefined;
    }
    const isWithin = above.bottom > from + TOLERANCE;
    return Math.max(above.top, isWithin ? from - STEP * height : above.bottom - height);
  }

  /** Where every entry begins and ends in the content of the list. */
  private places(): { top: number; bottom: number }[] {
    const start = this.element.getBoundingClientRect().top - this.element.scrollTop;
    return this.items().map(({ element }) => {
      const { top, bottom } = element.getBoundingClientRect();
      return { top: top - start, bottom: bottom - start };
    });
  }

  private report(entries: readonly IntersectionObserverEntry[]): void {
    const element = entries.filter(({ isIntersecting }) => isIntersecting).at(-1)?.target;
    if (element === undefined || element === this.shownElement) {
      return;
    }
    this.shownElement = element;
    const place = this.items().findIndex((item) => item.element === element);
    if (place !== -1) {
      this.shown.emit(place);
    }
  }

  private prefersNoMotion(): boolean {
    return this.window?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? true;
  }
}

function isMeantForOthers(event: KeyboardEvent): boolean {
  const { altKey, ctrlKey, metaKey, shiftKey, target } = event;
  return (
    event.defaultPrevented ||
    altKey ||
    ctrlKey ||
    metaKey ||
    shiftKey ||
    (target instanceof Element && target.closest(OWN_KEYS) !== null)
  );
}
