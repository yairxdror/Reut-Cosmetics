import { LOOKAHEAD_PX, SCROLL_CONTAINER_SELECTOR } from "@/lib/nearViewport";

// Decides when each image below the first screen starts downloading:
// - nothing starts until the first screen has finished loading (the window
//   "load" event), so it never takes bandwidth from the first screen (the
//   browser's own lazy loading starts images far below the fold right away
//   on slow connections);
// - then only images within LOOKAHEAD_PX of the visible area load, top to
//   bottom, MAX_PARALLEL at a time, and more join as the visitor scrolls, so
//   a visitor who stays near the top never downloads the bottom of the page;
// - an image that is actually on screen starts at once, without waiting;
// - an invisible image (visibility: hidden) loads only after the visible
//   ones near it;
// - an image that isn't displayed (a variant hidden by CSS) never loads.

type Entry = {
  element: HTMLElement;
  observers: Observers;
  onTurn: () => void;
  state: "waiting" | "loading" | "done";
  isNear: boolean;
  holdsSlot: boolean;
  timer?: ReturnType<typeof setTimeout>;
};

type Observers = { root: Element | null; near: IntersectionObserver; visible: IntersectionObserver };

export type QueuedImageHandle = {
  // Call when the image has loaded or failed, to free its slot.
  finished: () => void;
  // Call on unmount.
  cancel: () => void;
};

const MAX_PARALLEL = 2;
// A stuck download must not hold up the rest of the page.
const SLOT_TIMEOUT_MS = 10_000;

const waiting = new Set<Entry>();
const entriesByElement = new Map<Element, Entry>();
const observersByRoot = new Map<Element | null, Observers>();
let loadingCount = 0;
let firstScreenDone = false;
let isSetUp = false;

function setUp() {
  if (isSetUp) return;
  isSetUp = true;
  if (document.readyState === "complete") {
    firstScreenDone = true;
  } else {
    window.addEventListener(
      "load",
      () => {
        firstScreenDone = true;
        pump();
      },
      { once: true }
    );
  }
  // A hidden variant may become visible (rotation, resizing).
  window.addEventListener("resize", () => pump());
}

function observersFor(element: HTMLElement): Observers {
  const root = element.closest(SCROLL_CONTAINER_SELECTOR);
  let observers = observersByRoot.get(root);
  if (!observers) {
    observers = {
      root,
      near: new IntersectionObserver(handleNear, { root, rootMargin: `${LOOKAHEAD_PX}px 0px` }),
      visible: new IntersectionObserver(handleVisible, { root }),
    };
    observersByRoot.set(root, observers);
  }
  return observers;
}

function handleNear(records: IntersectionObserverEntry[]) {
  for (const record of records) {
    const entry = entriesByElement.get(record.target);
    if (entry) entry.isNear = record.isIntersecting;
  }
  pump();
}

// False for an image laid out but invisible (visibility: hidden, here or on
// an ancestor), like the before/after slider's other pairs, stacked under
// the one on show.
function isShown(element: HTMLElement) {
  return getComputedStyle(element).visibility === "visible";
}

function handleVisible(records: IntersectionObserverEntry[]) {
  for (const record of records) {
    const entry = entriesByElement.get(record.target);
    if (entry?.state === "waiting" && record.isIntersecting && isShown(entry.element)) start(entry, false);
  }
}

// Images at or below the top of the visible area come first, in page order;
// then near images the visitor has already scrolled past; last, invisible
// ones (the slider's other pairs), so they never hold up what's on show.
function priority(entry: Entry) {
  const rect = entry.element.getBoundingClientRect();
  const viewTop = entry.observers.root?.getBoundingClientRect().top ?? 0;
  if (!isShown(entry.element)) return 2e9 + rect.top;
  return rect.bottom > viewTop ? rect.top : 1e9 + (viewTop - rect.bottom);
}

function pump() {
  if (!firstScreenDone) return;
  while (loadingCount < MAX_PARALLEL) {
    let next: Entry | undefined;
    let nextPriority = Infinity;
    for (const entry of waiting) {
      // Not near yet, or not displayed (display: none here or on an ancestor).
      if (!entry.isNear || entry.element.getClientRects().length === 0) continue;
      const entryPriority = priority(entry);
      if (entryPriority < nextPriority) {
        next = entry;
        nextPriority = entryPriority;
      }
    }
    if (!next) return;
    start(next, true);
  }
}

function stopObserving(entry: Entry) {
  entry.observers.near.unobserve(entry.element);
  entry.observers.visible.unobserve(entry.element);
}

function start(entry: Entry, holdsSlot: boolean) {
  waiting.delete(entry);
  stopObserving(entry);
  entry.state = "loading";
  if (holdsSlot) {
    entry.holdsSlot = true;
    loadingCount++;
    entry.timer = setTimeout(() => settle(entry), SLOT_TIMEOUT_MS);
  }
  entry.onTurn();
}

function settle(entry: Entry) {
  if (entry.state === "done") return;
  entry.state = "done";
  entriesByElement.delete(entry.element);
  clearTimeout(entry.timer);
  if (entry.holdsSlot) {
    loadingCount--;
    pump();
  }
}

// Queues `element` (the waiting <img>); `onTurn` is called when it should
// start downloading its real image.
export function queueImage(element: HTMLElement, onTurn: () => void): QueuedImageHandle {
  setUp();
  const entry: Entry = { element, observers: observersFor(element), onTurn, state: "waiting", isNear: false, holdsSlot: false };
  waiting.add(entry);
  entriesByElement.set(element, entry);
  entry.observers.near.observe(element);
  entry.observers.visible.observe(element);
  return {
    finished: () => settle(entry),
    cancel: () => {
      waiting.delete(entry);
      stopObserving(entry);
      settle(entry);
    },
  };
}
