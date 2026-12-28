/** What moves with the arrow keys without a click before: whose key it is, and how to move. */

/** Places are fractions of a pixel. */
const TOLERANCE = 1;
/** What uses the arrow keys itself. */
const OWN_KEYS =
  'input, textarea, select, video, audio, [contenteditable], [role="listbox"], [role="radiogroup"], [role="slider"], [role="tablist"]';
/** What lies over the page while it is there: the page behind it stands still, wherever the focus is. */
const OPEN_ABOVE = 'dialog[open], [role="dialog"], [role="alertdialog"], [role="menu"]';

/** Whether something else than this scrolling box does something with the arrow key. */
export function isMeantForOthers(event: KeyboardEvent, box: Element): boolean {
  const above = [...box.ownerDocument.querySelectorAll(OPEN_ABOVE)];
  return (
    isCombined(event) ||
    above.some((element) => element.checkVisibility()) ||
    (event.target instanceof Element && usesKey(event.target, event.key, box))
  );
}

/** Gliding, unless the device is set to less motion. */
export function glideOf({ defaultView }: Document): ScrollBehavior {
  const isReduced = defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? true;
  return isReduced ? 'instant' : 'smooth';
}

export function focusEntry(entry: HTMLElement): void {
  entry.tabIndex = -1;
  entry.focus({ preventScroll: true });
}

function isCombined(event: KeyboardEvent): boolean {
  const { altKey, ctrlKey, metaKey, shiftKey, defaultPrevented } = event;
  return defaultPrevented || altKey || ctrlKey || metaKey || shiftKey;
}

/** Whether the element with the focus does something with the key itself, or a box around it inside the page scrolls. */
function usesKey(focused: Element, key: string, list: Element): boolean {
  if (focused.closest(OWN_KEYS) !== null) {
    return true;
  }
  for (
    let box: Element | null = focused;
    box !== null && !box.contains(list);
    box = box.parentElement
  ) {
    if (canScroll(box, key)) {
      return true;
    }
  }
  return false;
}

function canScroll(box: Element, key: string): boolean {
  const { overflowX, overflowY } = getComputedStyle(box);
  const isUpright = key === 'ArrowDown' || key === 'ArrowUp';
  const place = isUpright ? box.scrollTop : box.scrollLeft;
  const longest = isUpright
    ? box.scrollHeight - box.clientHeight
    : box.scrollWidth - box.clientWidth;
  const isForward = key === 'ArrowDown' || key === 'ArrowRight';
  const rest = isForward ? longest - place : place;
  return rest >= TOLERANCE && ['auto', 'scroll'].includes(isUpright ? overflowY : overflowX);
}
