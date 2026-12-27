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
/** How long the list has to stand still to have arrived; for browsers without `scrollend`. */
const REST_MS = 100;
/** What uses the arrow keys itself. */
const OWN_KEYS =
  'input, textarea, select, video, audio, [contenteditable], [role="listbox"], [role="radiogroup"], [role="slider"]';
/** What lies over the page while it is there: the page behind it stands still, wherever the focus is. */
const OPEN_ABOVE = 'dialog[open], [role="dialog"], [role="alertdialog"], [role="menu"]';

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
    '(focusin)': 'rememberFocus($event)',
    '(scroll)': 'move()',
    '(scrollend)': 'comeToRest()',
    '(pointerdown)': 'arrived()',
    '(touchstart)': 'hold($event)',
    '(touchend)': 'hold($event)',
    '(touchcancel)': 'hold($event)',
    '(wheel)': 'arrived()',
  },
})
export class SnapList {
  /** The place of the entry in the middle of the list, counted from 0: at the start and whenever it changes. */
  readonly shown = output<number>();

  /**
   * Whether the list is on its way or a finger lies on it. Entries that come or go meanwhile can throw it back to an earlier
   * one, because the browser then snaps to the place it last came to rest at: change them when this turns false.
   */
  readonly moving = output<boolean>();

  private readonly items = contentChildren(SnapItem);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  /** The entries on the line in the middle: two on the border between them. */
  private readonly inTheMiddle = new Set<Element>();
  private shownElement: Element | undefined;
  /** The entry to show again after a change of the size. */
  private kept: Element | undefined;
  /** Where the list glides to; the next key goes on from there. */
  private destination: number | undefined;
  /** The entry that had the focus last. */
  private focused: SnapItem | undefined;
  private held = false;
  private onTheWay = false;
  private rest: ReturnType<typeof setTimeout> | undefined;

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
      this.replaceLostFocus();
    });
    // Ahead of the observer above in every frame: what is shown is still the entry from before the change.
    const size = new ResizeObserver(() => {
      this.stayAtShown();
    });
    size.observe(this.element);
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.rest);
      size.disconnect();
      observer.disconnect();
    });
  }

  protected moveWithKey(event: KeyboardEvent): void {
    const down = event.key === 'ArrowDown';
    if ((!down && event.key !== 'ArrowUp') || this.isMeantForOthers(event, down)) {
      return;
    }
    event.preventDefault();
    // A key held down goes on from entry to entry, not past them.
    if (!event.repeat || this.destination === undefined) {
      this.glide(down);
    }
  }

  protected hold({ touches }: TouchEvent): void {
    this.held = touches.length > 0;
    this.move();
  }

  protected move(): void {
    this.setMoving(true);
    clearTimeout(this.rest);
    this.rest = setTimeout(() => {
      this.comeToRest();
    }, REST_MS);
  }

  protected comeToRest(): void {
    clearTimeout(this.rest);
    this.arrived();
    this.setMoving(this.held);
    this.takeFocusAlong();
  }

  protected rememberFocus({ target }: FocusEvent): void {
    this.focused = this.items().find(
      ({ element }) => target instanceof Node && element.contains(target),
    );
  }

  /** Enter would otherwise act on an entry nobody sees. A focus outside of the entries stays where it is. */
  private takeFocusAlong(): void {
    const { activeElement } = this.document;
    const { shownElement: shown } = this;
    const focused = this.items().find(({ element }) => element.contains(activeElement));
    if (focused !== undefined && focused.element !== shown && shown instanceof HTMLElement) {
      focusEntry(shown);
    }
  }

  /** An entry that goes takes the focus with it, back to the beginning of the page; what takes its place gets it. */
  private replaceLostFocus(): void {
    const { focused, document } = this;
    if (focused === undefined || this.items().includes(focused)) {
      return;
    }
    this.focused = undefined;
    const { top } = this.element.getBoundingClientRect();
    const next = this.items().find(
      ({ element }) => element.getBoundingClientRect().bottom > top + TOLERANCE,
    );
    if (next !== undefined && document.activeElement === document.body) {
      focusEntry(next.element);
    }
  }

  protected arrived(): void {
    this.destination = undefined;
  }

  /** After a change of the size, such as a turned phone, every entry lies elsewhere. */
  private stayAtShown(): void {
    const shown = this.shownElement;
    if (shown === undefined || this.kept !== undefined || (!this.onTheWay && this.fills(shown))) {
      return;
    }
    this.kept = shown;
    this.interrupt(() => {
      this.kept = undefined;
      this.arrived();
      const { top } = this.element.getBoundingClientRect();
      const distance = shown.getBoundingClientRect().top - top;
      // Not `scrollBy`: it would stop at the next entry.
      this.element.scrollTo({ top: this.element.scrollTop + distance, behavior: 'instant' });
    });
  }

  private fills(entry: Element): boolean {
    const page = this.element.getBoundingClientRect();
    const { top, bottom } = entry.getBoundingClientRect();
    return top <= page.top + TOLERANCE && bottom >= page.bottom - TOLERANCE;
  }

  /**
   * The browser carries a movement on to the place it chose before the change, even past a new position. It gives it up only
   * when the list does not scroll at all for a moment.
   */
  private interrupt(continueWith: () => void): void {
    this.element.style.overflow = 'clip';
    afterFrames(this.document, 2, () => {
      this.element.style.overflow = '';
      continueWith();
    });
  }

  private setMoving(moving: boolean): void {
    if (moving !== this.onTheWay) {
      this.onTheWay = moving;
      this.moving.emit(moving);
    }
  }

  private glide(down: boolean): void {
    const from = this.destination ?? this.element.scrollTop;
    const to = down ? this.placeBelow(from) : this.placeAbove(from);
    if (to === undefined) {
      return;
    }
    // Already there, the list will not scroll.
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
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        this.inTheMiddle.add(target);
      } else {
        this.inTheMiddle.delete(target);
      }
    }
    const element = [...this.inTheMiddle].at(-1);
    if (element === undefined || element === this.shownElement || this.kept !== undefined) {
      return;
    }
    this.shownElement = element;
    const place = this.items().findIndex((item) => item.element === element);
    if (place !== -1) {
      this.shown.emit(place);
    }
    if (!this.onTheWay) {
      this.takeFocusAlong();
    }
  }

  private prefersNoMotion(): boolean {
    const { defaultView } = this.document;
    return defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? true;
  }

  private isMeantForOthers(event: KeyboardEvent, down: boolean): boolean {
    const above = [...this.document.querySelectorAll(OPEN_ABOVE)];
    return (
      isCombined(event) ||
      above.some((element) => element.checkVisibility()) ||
      (event.target instanceof Element && usesKey(event.target, down, this.element))
    );
  }
}

function focusEntry(entry: HTMLElement): void {
  entry.tabIndex = -1;
  entry.focus({ preventScroll: true });
}

function afterFrames(document: Document, count: number, callback: () => void): void {
  document.defaultView?.requestAnimationFrame(() => {
    if (count > 1) {
      afterFrames(document, count - 1, callback);
    } else {
      callback();
    }
  });
}

function isCombined(event: KeyboardEvent): boolean {
  const { altKey, ctrlKey, metaKey, shiftKey, defaultPrevented } = event;
  return defaultPrevented || altKey || ctrlKey || metaKey || shiftKey;
}

/** Whether the element with the focus does something with the key itself, or a box around it inside the page scrolls. */
function usesKey(focused: Element, down: boolean, list: Element): boolean {
  if (focused.closest(OWN_KEYS) !== null) {
    return true;
  }
  for (
    let box: Element | null = focused;
    box !== null && !box.contains(list);
    box = box.parentElement
  ) {
    if (canScroll(box, down)) {
      return true;
    }
  }
  return false;
}

function canScroll(box: Element, down: boolean): boolean {
  const rest = down ? box.scrollHeight - box.clientHeight - box.scrollTop : box.scrollTop;
  return rest >= TOLERANCE && ['auto', 'scroll'].includes(getComputedStyle(box).overflowY);
}
