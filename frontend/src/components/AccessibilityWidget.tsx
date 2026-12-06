"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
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
}

// Direction-independent: which of the three rail segments the button sits
// on, and how far along it (0 to 1). Storing it this way — rather than raw
// pixels — means it stays sensible when RTL/LTR swap which side has the
// scrollbar-clearance margin, when the window resizes, etc.
interface RailPosition {
  rail: "bottom" | "left" | "right";
  fraction: number;
}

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
const PANEL_WIDTH = 280;
const PANEL_GAP = 12;
// Rough height of the panel's contents (title + 6 options + reset row +
// link). Used only to decide whether it fits above the button — if not, it
// opens below instead. Doesn't need to be exact: the panel also has its own
// max-height/overflow safety net for when this estimate runs short.
const PANEL_HEIGHT_ESTIMATE = 410;
// The browser's native scrollbar sits at the page's inline-end edge (left in
// RTL, right in LTR). Keep that side's rail clear of it with a wider margin.
const SCROLLBAR_CLEARANCE = 28;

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
function getSafeAreaInset(side: "bottom" | "left" | "right"): number {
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
  const minX = (isRtl ? SCROLLBAR_CLEARANCE : EDGE_MARGIN) + getSafeAreaInset("left");
  const rightMargin = (isRtl ? EDGE_MARGIN : SCROLLBAR_CLEARANCE) + getSafeAreaInset("right");
  // The full-screen scroller's height, not innerHeight: as a Home Screen web
  // app iOS reports innerHeight one status-bar height short of the real
  // screen (see the display-mode: standalone rule in globals.css), which
  // would park the button that far above the bottom corner.
  const viewportHeight = document.querySelector<HTMLElement>(".page-scroll")?.clientHeight || window.innerHeight;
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
  };
}

function railToPixel(rail: RailPosition, bounds: Bounds): Position {
  const { minX, maxX, minY, maxY } = bounds;
  if (rail.rail === "bottom") {
    return { x: minX + rail.fraction * (maxX - minX), y: maxY };
  }
  const y = maxY - rail.fraction * (maxY - minY);
  return { x: rail.rail === "left" ? minX : maxX, y };
}

// Given a free (unclamped) candidate point, snap it to whichever of the
// three rail segments (bottom edge, or straight up the left/right edge from
// there) is closest, expressed as a direction-independent fraction.
function pixelToRail(x: number, y: number, bounds: Bounds): RailPosition {
  const { minX, maxX, minY, maxY } = bounds;
  const bottomX = Math.min(Math.max(x, minX), maxX);
  const sideY = Math.min(Math.max(y, minY), maxY);

  const options: { rail: RailPosition; point: Position }[] = [
    {
      rail: { rail: "bottom", fraction: maxX > minX ? (bottomX - minX) / (maxX - minX) : 0 },
      point: { x: bottomX, y: maxY },
    },
    {
      rail: { rail: "left", fraction: maxY > minY ? (maxY - sideY) / (maxY - minY) : 0 },
      point: { x: minX, y: sideY },
    },
    {
      rail: { rail: "right", fraction: maxY > minY ? (maxY - sideY) / (maxY - minY) : 0 },
      point: { x: maxX, y: sideY },
    },
  ];

  const dist = (p: Position) => Math.hypot(x - p.x, y - p.y);
  return options.reduce((closest, opt) => (dist(opt.point) < dist(closest.point) ? opt : closest)).rail;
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
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(
    null
  );

  // Recomputed on every render from `rail` + the last measured layout, which
  // is re-measured after a resize, a direction change or a font-size change —
  // so no stale pixel values are left over from a different layout.
  const position = layout ? railToPixel(rail, layout.bounds) : null;

  useEffect(() => {
    applyPrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    function handleResize() {
      setLayout(measureLayout(buttonRef.current));
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setIsOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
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
  const isDefaultPosition = rail.rail === DEFAULT_RAIL.rail && rail.fraction === DEFAULT_RAIL.fraction;

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    const el = buttonRef.current;
    if (!el) return;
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

    const fresh = measureLayout(buttonRef.current);
    setLayout(fresh);
    setRail(pixelToRail(drag.originX + dx, drag.originY + dy, fresh.bounds));
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    const el = buttonRef.current;
    if (el?.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);

    if (!drag?.moved) {
      setIsOpen((prev) => !prev);
    }
    dragRef.current = null;
  }

  function getButtonStyle(): CSSProperties | undefined {
    if (!position) return undefined;
    return { left: position.x, top: position.y, bottom: "auto", insetInlineStart: "auto" };
  }

  function getPanelStyle(): CSSProperties | undefined {
    if (!position || !layout) return undefined;
    const { minX, minY, rightMargin } = layout.bounds;
    const { buttonWidth, buttonHeight, viewportWidth, viewportHeight } = layout;
    // Centered over the button horizontally (not just left-aligned with it),
    // so it stays visually attached to the button even when the button sits
    // right at an edge and the wider panel has to shift to stay on-screen.
    const buttonCenterX = position.x + buttonWidth / 2;
    const idealLeft = buttonCenterX - PANEL_WIDTH / 2;
    const maxLeft = Math.max(minX, viewportWidth - PANEL_WIDTH - rightMargin);
    const left = Math.min(Math.max(idealLeft, minX), maxLeft);

    // Prefer opening above the button; if there isn't roughly enough room
    // between the button and the top of the page (e.g. the button is
    // parked near the nav bar), open below it instead.
    const spaceAbove = position.y - minY;
    const openAbove = spaceAbove >= PANEL_HEIGHT_ESTIMATE;

    return {
      left,
      insetInlineStart: "auto",
      top: openAbove ? "auto" : position.y + buttonHeight + PANEL_GAP,
      bottom: openAbove ? viewportHeight - position.y + PANEL_GAP : "auto",
    };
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

          <Link href="/accessibility" className="a11y-statement-link" onClick={() => setIsOpen(false)}>
            {t("accessibility")}
          </Link>
        </div>
      )}
    </>
  );
}
