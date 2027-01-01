"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { HomeButton, LanguageButton } from "./NavControls";
import HamburgerButton from "./HamburgerButton";
import Sidebar from "./Sidebar";
import AccessibilityWidget from "./AccessibilityWidget";
import { useSitePath } from "./SiteLink";
import ServiceWorkerRegistration from "./ServiceWorkerRegistration";
import VisitTracker from "./VisitTracker";
import EditableImage from "@/components/EditableImage";
import Editable from "@/components/Editable";
import logo from "@/assets/images/logo.webp";
import { useLanguage } from "@/context/LanguageContext";
import { useAdmin } from "@/context/AdminContext";
import { AdminIcon, PencilIcon } from "@/components/icons";

// Links that spell out an email address or a phone number. They keep the
// browser's own menu, the only way to copy or save the address or number.
const COPYABLE_LINK_SELECTOR = 'a[href^="mailto:"], a.care-phone';

// The link around an event's target, which can be a text node when dragging.
function getLink(target: EventTarget | null): Element | null {
  const element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  return element?.closest("a") ?? null;
}

export default function SiteChrome({ children }: { children: ReactNode }) {
  const { path: pathname, goTo } = useSitePath();
  const router = useRouter();
  const { t } = useLanguage();
  const isHome = pathname === "/";
  // The FAQ page's add/edit/delete controls work for any logged-in admin
  // regardless of edit mode, so the toggle has nothing to do there —
  // hiding it avoids implying it's needed on that specific page.
  const isFaqPage = pathname === "/faq";
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isAdmin, isEditMode, toggleEditMode } = useAdmin();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Close the menu whenever the route changes. Done while rendering (React's
  // "adjust state when a prop changes" pattern) instead of in an effect, so
  // the new page never renders a frame with the menu still open.
  const [menuPathname, setMenuPathname] = useState(pathname);
  if (pathname !== menuPathname) {
    setMenuPathname(pathname);
    setIsMenuOpen(false);
  }

  // Start each newly opened page at the top, or at the part of it the link
  // names (/#location). Not on the first load: the page
  // already starts there, and a visitor who began scrolling before the app
  // finished loading (common on a slow connection) must not be sent back up.
  const scrolledPathnameRef = useRef(pathname);
  useEffect(() => {
    if (scrolledPathnameRef.current === pathname) return;
    scrolledPathnameRef.current = pathname;
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "instant" });
    else scrollContainerRef.current?.scrollTo(0, 0);
  }, [pathname]);

  // Keep --page-scrollbar-width (which ends the nav bar before the page's
  // scrollbar, see .nav-bar) equal to the scrollbar actually shown: a classic
  // desktop one is ~15px, an overlay one (phones, macOS) is 0, and a page too
  // short to scroll has none. The scroller's size changes when it appears or
  // goes. Written on the next frame: changing the nav's size right inside the
  // observer callback would trip the nav's own observers into a "loop" error.
  useEffect(() => {
    const scroller = scrollContainerRef.current;
    if (!scroller || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    let frame = 0;
    function syncScrollbarWidth() {
      if (!scroller) return;
      root.style.setProperty("--page-scrollbar-width", `${scroller.offsetWidth - scroller.clientWidth}px`);
    }
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(syncScrollbarWidth);
    });
    observer.observe(scroller);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    function blockImageContextMenu(event: MouseEvent) {
      if (!document.documentElement.classList.contains("no-select")) return;
      const target = event.target as HTMLElement;
      if (target.closest("img, svg, picture")) {
        event.preventDefault();
      }
    }
    document.addEventListener("contextmenu", blockImageContextMenu);
    return () => document.removeEventListener("contextmenu", blockImageContextMenu);
  }, []);

  // Links can only be pressed: no dragging them out, and no right-click or
  // long-press menu that shows or copies their address.
  useEffect(() => {
    function blockLinkMenu(event: MouseEvent) {
      const link = getLink(event.target);
      if (link && !link.matches(COPYABLE_LINK_SELECTOR)) event.preventDefault();
    }
    function blockLinkDrag(event: DragEvent) {
      if (getLink(event.target)) event.preventDefault();
    }
    document.addEventListener("contextmenu", blockLinkMenu);
    document.addEventListener("dragstart", blockLinkDrag);
    return () => {
      document.removeEventListener("contextmenu", blockLinkMenu);
      document.removeEventListener("dragstart", blockLinkDrag);
    };
  }, []);

  return (
    <div>
      <header className={`nav-bar ${isHome ? "nav-bar-home" : ""}`}>
        <div className="nav-bar-lang">
          <button
            type="button"
            className="nav-bar-logo-link"
            onClick={() => (isHome ? window.location.reload() : goTo("/"))}
            aria-label={t("ariaGoHome")}
          >
            <span className="nav-bar-brand">
              <span className="nav-bar-brand-main">
                <Editable contentKey="brandNameMain">{t("brandNameMain")}</Editable>
              </span>
              <span className="nav-bar-brand-sub">
                <Editable contentKey="brandNameSub">{t("brandNameSub")}</Editable>
              </span>
            </span>
            <span className="nav-bar-logo-frame">
              <EditableImage
                imageKey="logo"
                fallbackSrc={logo}
                alt="Reut Yakobi"
                sizes="44px"
                style={{ objectFit: "contain" }}
                preload
              />
            </span>
          </button>
        </div>
        <div className="nav-bar-side">
          <HamburgerButton isOpen={isMenuOpen} onClick={() => setIsMenuOpen((prev) => !prev)} />
          <LanguageButton />
          {!isHome && <HomeButton />}
          {isAdmin && !isFaqPage && (
            <button
              type="button"
              className="btn-glass-thin btn-icon-only"
              onClick={toggleEditMode}
              aria-pressed={isEditMode}
              aria-label={t("editModeToggle")}
              title={t("editModeToggle")}
            >
              <PencilIcon size={22} />
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              className="btn-glass-thin btn-icon-only nav-bar-admin-badge"
              onClick={() => router.push("/admin")}
              aria-label={t("adminBadge")}
              title={t("adminBadge")}
            >
              <AdminIcon size={22} />
              <span className="nav-bar-admin-label">{t("adminBadge")}</span>
            </button>
          )}
        </div>
      </header>
      <Sidebar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      <div className="page-scroll" ref={scrollContainerRef}>
        <main className="page-main">
          {children}
        </main>
      </div>
      <AccessibilityWidget />
      <ServiceWorkerRegistration />
      <VisitTracker />
    </div>
  );
}
