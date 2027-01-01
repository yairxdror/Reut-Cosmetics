"use client";

import { useEffect, useRef, type ComponentType } from "react";
import SiteLink, { useSitePath } from "@/components/SiteLink";
import logo from "@/assets/images/logo.webp";
import { useLanguage, type TranslationKey } from "@/context/LanguageContext";
import { useAdmin } from "@/context/AdminContext";
import { logoutAdmin } from "@/lib/adminAuth";
import EditableImage from "@/components/EditableImage";
import {
  BookOpenIcon,
  ClipboardIcon,
  CloseIcon,
  EyebrowIcon,
  BrowPenIcon,
  GraduationCapIcon,
  ImageIcon,
  LeafIcon,
  LipstickIcon,
  LogoutIcon,
  PersonIcon,
  QuestionIcon,
} from "@/components/icons";

type NavItem = { href: string; key: TranslationKey; icon: ComponentType<{ size?: number }> };

// Same order and icons as the service cards on the home page, and then the
// photos of all of them.
const SERVICE_ITEMS: NavItem[] = [
  { href: "/courses", key: "privateCourses", icon: GraduationCapIcon },
  { href: "/permanent-makeup", key: "service1Title", icon: BrowPenIcon },
  { href: "/eyebrow-design", key: "ebPageTitle", icon: EyebrowIcon },
  { href: "/bridal-makeup", key: "service2Title", icon: LipstickIcon },
  { href: "/facial-waxing", key: "service4Title", icon: LeafIcon },
  { href: "/works", key: "worksTitle", icon: ImageIcon },
];

const INFO_ITEMS: NavItem[] = [
  { href: "/faq", key: "faq", icon: QuestionIcon },
  { href: "/care-instructions", key: "careInstructions", icon: BookOpenIcon },
  { href: "/health-declaration", key: "healthDeclaration", icon: ClipboardIcon },
];

// The short keys hold the same names split over two lines, so all three fit
// side by side; screen readers get the name without the break.
const LEGAL_ITEMS: { href: string; key: TranslationKey; shortKey: TranslationKey }[] = [
  { href: "/privacy-policy", key: "privacyPolicy", shortKey: "menuPrivacy" },
  { href: "/terms", key: "termsOfUse", shortKey: "menuTerms" },
  { href: "/accessibility", key: "accessibility", shortKey: "menuAccessibility" },
];

export default function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const { isAdmin } = useAdmin();
  const { path: pathname } = useSitePath();
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const scrollContainer = document.querySelector<HTMLElement>(".page-scroll");
    if (scrollContainer) scrollContainer.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (scrollContainer) scrollContainer.style.overflow = "";
    };
  }, [isOpen, onClose]);

  // Keyboard and screen-reader users continue inside the menu when it opens,
  // and return to the button that opened it when it closes. Kept apart from
  // the effect above, which re-runs whenever onClose changes.
  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    const opener = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus({ preventScroll: true });

    return () => {
      if (panel?.contains(document.activeElement)) opener?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  function renderSection(id: string, title: string, items: NavItem[]) {
    return (
      <section className="sidebar-section">
        <h2 className="sidebar-section-title" id={id}>
          {title}
        </h2>
        <ul className="sidebar-list" aria-labelledby={id}>
          {items.map(({ href, key, icon: ItemIcon }) => (
            <li key={href}>
              <SiteLink
                href={href}
                className="sidebar-link"
                aria-current={pathname === href ? "page" : undefined}
                onClick={onClose}
              >
                <ItemIcon size={21} />
                <span>{t(key)}</span>
              </SiteLink>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? "sidebar-overlay-open" : ""}`} onClick={onClose} />
      <aside
        ref={panelRef}
        className={`sidebar-panel ${isOpen ? "sidebar-panel-open" : ""}`}
        aria-hidden={!isOpen}
      >
        <div className="sidebar-header">
          <SiteLink href="/" className="sidebar-brand" onClick={onClose} aria-label={t("adminVisitsPageHome")}>
            <span className="footer-brand-text">
              <span className="footer-brand-main">{t("brandNameMain")}</span>
              <span className="footer-brand-sub">{t("brandNameSub")}</span>
            </span>
            <span className="footer-logo-frame">
              <EditableImage
                imageKey="logo"
                fallbackSrc={logo}
                alt=""
                sizes="44px"
                style={{ objectFit: "contain" }}
                editable={false}
              />
            </span>
          </SiteLink>
          <button
            ref={closeButtonRef}
            type="button"
            className="btn-glass-thin btn-icon-only"
            onClick={onClose}
            aria-label={t("ariaCloseMenu")}
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <nav className="sidebar-nav" aria-label={t("menu")}>
          {renderSection(
            "sidebar-services-title",
            `${t("servicesTitleKicker")} ${t("servicesTitleMain")}`,
            SERVICE_ITEMS
          )}
          {renderSection(
            "sidebar-info-title",
            t("menuInfoTitle"),
            INFO_ITEMS.filter((item) => item.href !== "/health-declaration" || isAdmin)
          )}
          <div className="sidebar-footer">
            {isAdmin ? (
              <button
                type="button"
                className="sidebar-link sidebar-link-logout"
                onClick={() => {
                  logoutAdmin();
                  onClose();
                }}
              >
                <LogoutIcon size={21} />
                <span>{t("logout")}</span>
              </button>
            ) : (
              <SiteLink
                href="/login"
                className="sidebar-link"
                aria-current={pathname === "/login" ? "page" : undefined}
                onClick={onClose}
              >
                <PersonIcon size={21} />
                <span>{t("login")}</span>
              </SiteLink>
            )}
            <ul className="sidebar-legal">
              {LEGAL_ITEMS.map(({ href, key, shortKey }) => (
                <li key={href}>
                  <SiteLink
                    href={href}
                    className="sidebar-legal-link"
                    aria-label={t(key)}
                    aria-current={pathname === href ? "page" : undefined}
                    onClick={onClose}
                  >
                    {t(shortKey)}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </aside>
    </>
  );
}
