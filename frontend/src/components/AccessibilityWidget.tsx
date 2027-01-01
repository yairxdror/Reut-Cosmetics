"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import SiteLink from "@/components/SiteLink";
import {
  AccessibilityIcon,
  TextSizeIcon,
  ContrastIcon,
  PauseIcon,
  UnderlineIcon,
  BookOpenIcon,
  DropletIcon,
} from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";

type FontScale = "normal" | "large" | "xlarge";

interface A11yPrefs {
  fontScale: FontScale;
  highContrast: boolean;
  reduceMotion: boolean;
  underlineLinks: boolean;
  readableFont: boolean;
  grayscale: boolean;
}

interface Position {
  x: number;
  y: number;
}

interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  rightMargin: number;
}

// Everything the button and panel are positioned against, read from the DOM.
interface Layout {
  bounds: Bounds;
  buttonWidth: number;
  buttonHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  // How far below the bottom of the area fixed elements are placed in the
  // screen really ends: 0, except in an iOS Home Screen web app.
  bottomOverhang: number;
  // The highest the panel may reach when it doesn't fit below the nav bar:
  // just under the status bar/notch, covering the nav.
  screenTop: number;
}

interface PanelSize {
  width: number;
  height: number;
}

// Which of the three rail segments the button sits on, and where along it.
// On the bottom: a fraction (0 to 1) of the width, so it stays sensible when
// RTL/LTR swap the side of the page's scrollbar or the screen rotates. On a
// side: the distance in pixels from the nearer end of that side, so a phone
// browser's toolbars hiding or returning (which changes the height) doesn't
// shift it.
type RailPosition =
  | { rail: "bottom"; fraction: number }
  | { rail: "left" | "right"; from: "top" | "bottom"; offset: number };

const DEFAULT_PREFS: A11yPrefs = {
  fontScale: "normal",
  highContrast: false,
  reduceMotion: false,
  underlineLinks: false,
  readableFont: false,
  grayscale: false,
};
const DEFAULT_RAIL: RailPosition = { rail: "bottom", fraction: 1 };

const STORAGE_KEY = "a11yPrefs";
const EDGE_MARGIN = 12;
const DRAG_THRESHOLD = 4;
const PANEL_GAP = 12;
// Only for the panel's very first render, before it has been measured. That
// pass is never painted: the layout effect below measures the real size and
// re-places it first.
const UNMEASURED_PANEL: PanelSize = { width: 280, height: 0 };

const FONT_CLASSES: Record<FontScale, string | null> = {
  normal: null,
  large: "a11y-font-lg",
  xlarge: "a11y-font-xl",
};

function applyPrefs(prefs: A11yPrefs) {
  const root = document.documentElement;
  root.classList.remove("a11y-font-lg", "a11y-font-xl");
  const fontClass = FONT_CLASSES[prefs.fontScale];
  if (fontClass) root.classList.add(fontClass);
  root.classList.toggle("a11y-contrast", prefs.highContrast);
  root.classList.toggle("a11y-reduce-motion", prefs.reduceMotion);
  root.classList.toggle("a11y-underline-links", prefs.underlineLinks);
  root.classList.toggle("a11y-readable-font", prefs.readableFont);
  root.classList.toggle("a11y-grayscale", prefs.grayscale);
}

// Reads a --safe-area-inset-* custom property (set from env(safe-area-
// inset-*) in globals.css) so the drag bounds below can keep the button
// clear of the home indicator and a landscape notch on iPhones, the same
// way the CSS fallback position already does.
function getSafeAreaInset(side: "top" | "bottom" | "left" | "right"): number {
  if (typeof document === "undefined") return 0;
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--safe-area-inset-${side}`);
  return Number.parseFloat(value) || 0;
}

function readStoredPrefs(): A11yPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? { ...DEFAULT_PREFS, ...JSON.parse(stored) } : DEFAULT_PREFS;
  } catch {
    // ignore malformed stored value
    return DEFAULT_PREFS;
  }
}

// Reads the DOM, so call it only from effects and event handlers, never
// while rendering.
function measureLayout(button: HTMLElement | null): Layout {
  const buttonWidth = button?.offsetWidth ?? 48;
  const buttonHeight = button?.offsetHeight ?? 48;
  const navHeight = document.querySelector<HTMLElement>(".nav-bar")?.offsetHeight ?? 0;
  const bottomMargin = EDGE_MARGIN + getSafeAreaInset("bottom");
  const isRtl = document.documentElement.dir === "rtl";
  const scroller = document.querySelector<HTMLElement>(".page-scroll");
  // The page scrolls inside .page-scroll, whose scrollbar sits at its
  // inline-end edge (left in RTL, right in LTR) and covers that strip of the
  // screen. Measured rather than assumed: a classic desktop scrollbar takes
  // about 15px, an overlay one (phones, tablets, macOS by default) takes none
  // — so on a phone both sides get the same margin.
  const scrollbarWidth = scroller ? Math.max(0, scroller.offsetWidth - scroller.clientWidth) : 0;
  const minX = EDGE_MARGIN + (isRtl ? scrollbarWidth : 0) + getSafeAreaInset("left");
  const rightMargin = EDGE_MARGIN + (isRtl ? 0 : scrollbarWidth) + getSafeAreaInset("right");
  // The full-screen scroller's height, not innerHeight: as a Home Screen web
  // app iOS reports innerHeight one status-bar height short of the real
  // screen (see the display-mode: standalone rule in globals.css), which
  // would park the button that far above the bottom corner.
  const viewportHeight = scroller?.clientHeight || window.innerHeight;
  return {
    bounds: {
      minX,
      maxX: Math.max(minX, window.innerWidth - buttonWidth - rightMargin),
      maxY: Math.max(bottomMargin, viewportHeight - buttonHeight - bottomMargin),
      minY: navHeight + EDGE_MARGIN,
      rightMargin,
    },
    buttonWidth,
    buttonHeight,
    viewportWidth: window.innerWidth,
    viewportHeight,
    bottomOverhang: window.matchMedia("(display-mode: standalone)").matches
      ? Math.max(0, viewportHeight - window.innerHeight)
      : 0,
    screenTop: EDGE_MARGIN + getSafeAreaInset("top"),
  };
}

function railToPixel(rail: RailPosition, bounds: Bounds): Position {
  const { minX, maxX, minY, maxY } = bounds;
  if (rail.rail === "bottom") {
    return { x: minX + rail.fraction * (maxX - minX), y: maxY };
  }
  const y = Math.min(Math.max(rail.from === "top" ? minY + rail.offset : maxY - rail.offset, minY), maxY);
  return { x: rail.rail === "left" ? minX : maxX, y };
}

// Given a free (unclamped) candidate point, snap it to whichever of the
// three rail segments (bottom edge, or straight up the left/right edge from
// there) is closest.
function pixelToRail(x: number, y: number, bounds: Bounds): RailPosition {
  const { minX, maxX, minY, maxY } = bounds;
  const bottomX = Math.min(Math.max(x, minX), maxX);
  const sideY = Math.min(Math.max(y, minY), maxY);

  const side = (rail: "left" | "right"): RailPosition =>
    sideY - minY < maxY - sideY
      ? { rail, from: "top", offset: sideY - minY }
      : { rail, from: "bottom", offset: maxY - sideY };

  const options: { rail: RailPosition; point: Position }[] = [
    {
      rail: { rail: "bottom", fraction: maxX > minX ? (bottomX - minX) / (maxX - minX) : 0 },
      point: { x: bottomX, y: maxY },
    },
    {
      rail: side("left"),
      point: { x: minX, y: sideY },
    },
    {
      rail: side("right"),
      point: { x: maxX, y: sideY },
    },
  ];

  const dist = (p: Position) => Math.hypot(x - p.x, y - p.y);
  return options.reduce((closest, opt) => (dist(opt.point) < dist(closest.point) ? opt : closest)).rail;
}

// Vertical placement for a fixed element whose top is `top`. Anything on the
// lower part of the screen is tied to the bottom edge: while a phone
// browser's toolbars slide in or out during a scroll, the browser itself
// keeps bottom-anchored elements in place, whereas a `top` value would only be
// corrected by a new measurement after the toolbars come to rest.
function anchorVertically(
  top: number,
  height: number,
  anchor: "top" | "bottom",
  layout: Layout
): CSSProperties {
  return anchor === "top"
    ? { top, bottom: "auto" }
    : { top: "auto", bottom: layout.viewportHeight - top - height - layout.bottomOverhang };
}

function getAnchor(rail: RailPosition): "top" | "bottom" {
  return rail.rail === "bottom" ? "bottom" : rail.from;
}

interface PanelOption {
  // Height available to the panel in this placement.
  room: number;
  // Where it goes when it is shown at the given height.
  place: (height: number) => { left: number; top: number };
}

// Picks where the panel opens, from its real measured size, so it always
// stays on screen: above the button, else below it, else beside it — first
// keeping clear of the nav bar, then (on short screens such as a phone in
// landscape) letting it cover the nav. If no placement fits it whole, it
// takes the one with the most room and scrolls inside.
function placePanel(
  position: Position,
  layout: Layout,
  panel: PanelSize,
  anchor: "top" | "bottom"
): CSSProperties {
  const { minX, minY, maxY, rightMargin } = layout.bounds;
  const { buttonWidth, buttonHeight, viewportWidth, screenTop } = layout;
  const buttonTop = position.y;
  const buttonBottom = position.y + buttonHeight;
  const lowest = maxY + buttonHeight;

  // Above/below: centered on the button horizontally (not just aligned with
  // its edge), so it stays visually attached to the button even when the
  // button sits right at an edge and the wider panel has to shift to stay
  // on screen.
  const maxLeft = Math.max(minX, viewportWidth - rightMargin - panel.width);
  const centeredLeft = Math.min(Math.max(position.x + buttonWidth / 2 - panel.width / 2, minX), maxLeft);
  const above = (limit: number): PanelOption => ({
    room: buttonTop - PANEL_GAP - limit,
    place: (height) => ({ left: centeredLeft, top: buttonTop - PANEL_GAP - height }),
  });
  const below: PanelOption = {
    room: lowest - buttonBottom - PANEL_GAP,
    place: () => ({ left: centeredLeft, top: buttonBottom + PANEL_GAP }),
  };

  // Beside: on whichever side of the button has more room, vertically
  // centered on it, but kept below the nav bar unless it's too tall for that.
  const roomLeft = position.x - PANEL_GAP - minX;
  const roomRight = viewportWidth - rightMargin - (position.x + buttonWidth + PANEL_GAP);
  const sideLeft =
    roomRight >= roomLeft ? position.x + buttonWidth + PANEL_GAP : position.x - PANEL_GAP - panel.width;
  const besideFits = Math.max(roomLeft, roomRight) >= panel.width;
  const beside = (limit: number): PanelOption => ({
    room: lowest - limit,
    place: (height) => {
      const centeredTop = buttonTop + buttonHeight / 2 - height / 2;
      return { left: sideLeft, top: Math.max(screenTop, Math.min(Math.max(centeredTop, minY), lowest - height)) };
    },
  });

  const options = [
    above(minY),
    below,
    ...(besideFits ? [beside(minY)] : []),
    above(screenTop),
    ...(besideFits ? [beside(screenTop)] : []),
  ];
  const chosen =
    options.find((option) => option.room >= panel.height) ??
    options.reduce((best, option) => (option.room > best.room ? option : best));
  const room = Math.max(0, chosen.room);
  const height = Math.min(panel.height, room);
  const { left, top } = chosen.place(height);
  return { left, right: "auto", ...anchorVertically(top, height, anchor, layout), maxHeight: room };
}

export default function AccessibilityWidget() {
  const { language, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  // Read straight from storage on the client. Safe for hydration because
  // prefs only show up inside the panel, which is closed on the first render.
  const [prefs, setPrefs] = useState<A11yPrefs>(readStoredPrefs);
  // Position is never persisted — every page load starts at the default
  // corner, regardless of where it was dragged to before.
  const [rail, setRail] = useState<RailPosition>(DEFAULT_RAIL);
  // Null until first measured after mount; until then the button sits at its
  // CSS fallback position (also what the server renders).
  const [layout, setLayout] = useState<Layout | null>(null);
  // The open panel's real size, so it can be placed where it fits.
  const [panelSize, setPanelSize] = useState<PanelSize | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(
    null
  );
  // Whether the last press dragged the button: the click the browser sends
  // after a drag must not open the panel.
  const wasDraggedRef = useRef(false);

  // Recomputed on every render from `rail` + the last measured layout, which
  // is re-measured after a resize, a direction change or a font-size change —
  // so no stale pixel values are left over from a different layout.
  const position = layout ? railToPixel(rail, layout.bounds) : null;

  useEffect(() => {
    applyPrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    // Re-measure whenever the screen or what the rail is fitted to changes
    // size: a resize or rotation, the scroller (iOS toolbars, its scrollbar
    // appearing on a longer page) or the nav bar. Batched to one measurement
    // per frame, outside the ResizeObserver callback itself.
    let frame = 0;
    function scheduleMeasure() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setLayout(measureLayout(buttonRef.current)));
    }
    window.addEventListener("resize", scheduleMeasure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleMeasure);
    for (const selector of [".page-scroll", ".nav-bar"]) {
      const element = document.querySelector(selector);
      if (element) observer?.observe(element);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", scheduleMeasure);
      observer?.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    // Measures the open panel before it is painted — again whenever the
    // layout is re-measured (which also covers the font-size option changing
    // its size while it's open), and whenever its contents change size
    // without a re-measure, as a safety net (e.g. labels re-wrapping).
    const panel = panelRef.current;
    if (!isOpen || !panel) return;
    function measurePanel() {
      if (!panel) return;
      // Its natural size: lift the max-height for the reading, so contents
      // clipped by an earlier placement (and reflowed around an inner
      // scrollbar) don't skew it.
      const placedMaxHeight = panel.style.maxHeight;
      panel.style.maxHeight = "none";
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      panel.style.maxHeight = placedMaxHeight;
      setPanelSize((prev) => (prev?.width === width && prev.height === height ? prev : { width, height }));
    }
    measurePanel();
    // The children, not the panel itself: its own box stops changing once a
    // max-height clips it. Deferred a frame, outside the observer callback.
    let frame = 0;
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(measurePanel);
          });
    for (const child of panel.children) observer?.observe(child);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [isOpen, layout]);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setIsOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // Keyboard users go back to the button instead of losing their place.
      if (panelRef.current?.contains(document.activeElement)) buttonRef.current?.focus({ preventScroll: true });
      setIsOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    // Measures on mount, and again whenever something it depends on changes:
    // switching language flips text direction, which moves the scrollbar
    // (and its clearance margin) to the other side, and the font-size prefs
    // resize both the button (sized in rem) and the nav bar. LanguageContext
    // updates `dir` in its own effect on this same `language` change; since
    // this component sits deeper in the tree, its effects run first, so wait
    // a frame to make sure `dir` has actually been applied before re-reading it.
    const raf = requestAnimationFrame(() => setLayout(measureLayout(buttonRef.current)));
    return () => cancelAnimationFrame(raf);
  }, [language, prefs]);

  function update(next: A11yPrefs) {
    setPrefs(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function cycleFontScale() {
    const order: FontScale[] = ["normal", "large", "xlarge"];
    const next = order[(order.indexOf(prefs.fontScale) + 1) % order.length];
    update({ ...prefs, fontScale: next });
  }

  function toggle(key: "highContrast" | "reduceMotion" | "underlineLinks" | "readableFont" | "grayscale") {
    update({ ...prefs, [key]: !prefs[key] });
  }

  function reset() {
    update(DEFAULT_PREFS);
  }

  function resetPosition() {
    setRail(DEFAULT_RAIL);
  }

  const isDefaultPrefs =
    prefs.fontScale === DEFAULT_PREFS.fontScale &&
    prefs.highContrast === DEFAULT_PREFS.highContrast &&
    prefs.reduceMotion === DEFAULT_PREFS.reduceMotion &&
    prefs.underlineLinks === DEFAULT_PREFS.underlineLinks &&
    prefs.readableFont === DEFAULT_PREFS.readableFont &&
    prefs.grayscale === DEFAULT_PREFS.grayscale;
  const isDefaultPosition = rail.rail === "bottom" && rail.fraction === 1;

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    const el = buttonRef.current;
    if (!el) return;
    wasDraggedRef.current = false;
    const rect = el.getBoundingClientRect();
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };
    el.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return;
    if (!drag.moved) setIsOpen(false);
    drag.moved = true;
    wasDraggedRef.current = true;

    const fresh = measureLayout(buttonRef.current);
    setLayout(fresh);
    setRail(pixelToRail(drag.originX + dx, drag.originY + dy, fresh.bounds));
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const el = buttonRef.current;
    if (el?.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
    dragRef.current = null;
  }

  // A click, not pointerup, so Enter, Space and screen readers open it too.
  // Those send a click with no press before it (detail 0).
  function handleClick(event: ReactMouseEvent<HTMLButtonElement>) {
    if (wasDraggedRef.current && event.detail !== 0) return;
    setIsOpen((prev) => !prev);
  }

  // Clears the CSS fallback's right/bottom with their physical names, never
  // a logical one like inset-inline-start: in LTR that is the same property
  // as left, and whichever of the two was written last would win.
  function getButtonStyle(): CSSProperties | undefined {
    if (!position || !layout) return undefined;
    return {
      left: position.x,
      right: "auto",
      ...anchorVertically(position.y, layout.buttonHeight, getAnchor(rail), layout),
    };
  }

  function getPanelStyle(): CSSProperties | undefined {
    if (!position || !layout) return undefined;
    return placePanel(position, layout, panelSize ?? UNMEASURED_PANEL, getAnchor(rail));
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="a11y-toggle"
        style={getButtonStyle()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
        aria-label={t("a11yToggleLabel")}
        aria-expanded={isOpen}
      >
        <AccessibilityIcon size={24} />
      </button>

      {isOpen && (
        <div className="a11y-panel" ref={panelRef} style={getPanelStyle()} role="dialog" aria-label={t("a11yPanelLabel")}>
          <h2 className="a11y-panel-title">{t("a11yPanelTitle")}</h2>

          <div className="a11y-options-grid">
            <button type="button" className="a11y-option" onClick={cycleFontScale} aria-pressed={prefs.fontScale !== "normal"}>
              <TextSizeIcon size={22} />
              <span>{t("a11yFontSize")}</span>
            </button>

            <button
              type="button"
              className="a11y-option"
              onClick={() => toggle("highContrast")}
              aria-pressed={prefs.highContrast}
            >
              <ContrastIcon size={22} />
              <span>{t("a11yHighContrast")}</span>
            </button>

            <button
              type="button"
              className="a11y-option"
              onClick={() => toggle("reduceMotion")}
              aria-pressed={prefs.reduceMotion}
            >
              <PauseIcon size={22} />
              <span>{t("a11yReduceMotion")}</span>
            </button>

            <button
              type="button"
              className="a11y-option"
              onClick={() => toggle("underlineLinks")}
              aria-pressed={prefs.underlineLinks}
            >
              <UnderlineIcon size={22} />
              <span>{t("a11yUnderlineLinks")}</span>
            </button>

            <button
              type="button"
              className="a11y-option"
              onClick={() => toggle("readableFont")}
              aria-pressed={prefs.readableFont}
            >
              <BookOpenIcon size={22} />
              <span>{t("a11yReadableFont")}</span>
            </button>

            <button
              type="button"
              className="a11y-option"
              onClick={() => toggle("grayscale")}
              aria-pressed={prefs.grayscale}
            >
              <DropletIcon size={22} />
              <span>{t("a11yGrayscale")}</span>
            </button>
          </div>

          <div className="a11y-reset-row">
            <button type="button" className="a11y-reset" onClick={reset} disabled={isDefaultPrefs}>
              {t("a11yResetSettings")}
            </button>

            <button type="button" className="a11y-reset" onClick={resetPosition} disabled={isDefaultPosition}>
              {t("a11yResetPosition")}
            </button>
          </div>

          <SiteLink href="/accessibility" className="a11y-statement-link" onClick={() => setIsOpen(false)}>
            {t("accessibility")}
          </SiteLink>
        </div>
      )}
    </>
  );
}
