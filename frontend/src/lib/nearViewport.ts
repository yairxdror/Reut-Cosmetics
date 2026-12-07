import { useEffect, useState, type RefObject } from "react";

// How far ahead of the visible area the page starts downloading what's below
// the first screen (images, the map, the reviews): early enough to be ready
// by the time the visitor scrolls there, while a visitor who stays near the
// top never downloads the bottom of the page. Kept below the smallest gap
// between the first screen and the map section (about 2300px, on a 2560x1440
// monitor), so the map never loads without scrolling.
export const LOOKAHEAD_PX = 1500;

// The site scrolls inside this container (see SiteChrome), not the window.
// Observers need it as their root, or the lookahead margin is clipped away.
export const SCROLL_CONTAINER_SELECTOR = ".page-scroll";

// True once the element has come within LOOKAHEAD_PX of the visible area,
// and stays true from then on.
export function useIsNear(ref: RefObject<Element | null>): boolean {
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || isNear) return;

    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setIsNear(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setIsNear(true);
        observer.disconnect();
      },
      { root: element.closest(SCROLL_CONTAINER_SELECTOR), rootMargin: `${LOOKAHEAD_PX}px 0px` }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, isNear]);

  return isNear;
}
