"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import heroProduct from "@/assets/images/hero-product.webp";
import heroProduct828 from "@/assets/images/sizes/hero-product-828.webp";
import heroProduct1280 from "@/assets/images/sizes/hero-product-1280.webp";

// The hero is the first thing a visitor waits for, so it downloads ahead of
// the scripts, and in the smallest copy that is still sharp on the screen:
// 828px or 1280px wide on phones, the full 1672px only on large screens.
// Its displayed width: the full screen up to 569px, then 570px (the
// 320px-tall box limits it) up to 860px, then about half the screen.
const HERO_VARIANTS = [heroProduct828, heroProduct1280];
const HERO_SIZES = "(max-width: 569px) 100vw, (max-width: 860px) 570px, 52vw";
import { useLanguage } from "@/context/LanguageContext";
import { useAdmin } from "@/context/AdminContext";
import { WHATSAPP_URL } from "@/lib/contact";
import Editable from "@/components/Editable";
import EditableImage from "@/components/EditableImage";
import {
  CrownIcon,
  DiamondIcon,
  HeartIcon,
  PersonIcon,
  ShieldIcon,
  VipBadgeIcon,
  WhatsAppIcon,
} from "@/components/icons";
import Services from "@/components/Services";
import BeforeAfter from "@/components/BeforeAfter";
import Location from "@/components/Location";
import Reviews from "@/components/Reviews";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";

const FEATURES = [
  { icon: VipBadgeIcon, key: "featureDiagnostics" as const },
  { icon: PersonIcon, key: "featurePersonalService" as const },
  { icon: DiamondIcon, key: "featureEquipped" as const },
  { icon: ShieldIcon, key: "featureMaterials" as const },
];

export default function Home() {
  const { t, language } = useLanguage();
  const { isAdmin } = useAdmin();
  const ctaCore = t("whatsappCtaCore");
  const ctaSuffix = t("whatsappCtaSuffix");
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const heroBadgeGlintRef = useRef<HTMLSpanElement>(null);

  // The CTA remains in the hero's normal document flow until its center
  // meets the nav bar's center. The very same element then becomes fixed at
  // those identical viewport coordinates. This makes its travel native page
  // movement instead of a JavaScript approximation of the scroll. Guests
  // get the effect everywhere; signed-in admins get it on desktop only.
  useLayoutEffect(() => {
    const scrollEl = document.querySelector<HTMLElement>(".page-scroll");
    const navEl = document.querySelector<HTMLElement>(".nav-bar");
    const anchorEl = document.querySelector<HTMLElement>(".hero-cta-row");
    const ctaEl = ctaRef.current;
    if (!scrollEl || !navEl || !anchorEl || !ctaEl) return;

    const scrollContainer = scrollEl;
    const navBar = navEl;
    const anchor = anchorEl;
    const cta = ctaEl;

    const SHRINK_START = 0.65;
    const DOCK_GAP = 12;
    let dockScrollTop = 1;

    function update() {
      const effectEnabled = !isAdmin || window.innerWidth > 860;
      if (!effectEnabled) {
        cta.classList.remove("is-docked");
        cta.style.setProperty("--wa-shrink", "0");
        cta.style.setProperty("--wa-approach", "0");
        return;
      }

      const progress = Math.min(Math.max(scrollContainer.scrollTop / dockScrollTop, 0), 1);
      const approach = Math.min(Math.max((progress - SHRINK_START) / (1 - SHRINK_START), 0), 1);
      const mobileShrink = window.innerWidth <= 560 ? approach : 0;

      cta.classList.toggle("is-docked", scrollContainer.scrollTop >= dockScrollTop);
      cta.style.setProperty("--wa-shrink", String(mobileShrink));
      cta.style.setProperty("--wa-approach", String(approach));
    }

    // How far the button must move sideways, on its way up, to dock between
    // the logo and the nav buttons: in a narrow desktop window its own column
    // reaches the logo. Phones fit by shrinking the button instead.
    function getDockShift(center: number) {
      const logoRect = navBar.querySelector<HTMLElement>(".nav-bar-logo-link")?.getBoundingClientRect();
      const sideRect = navBar.querySelector<HTMLElement>(".nav-bar-side")?.getBoundingClientRect();
      if (window.innerWidth <= 860 || !logoRect || !sideRect) return 0;
      const [first, second] = logoRect.left < sideRect.left ? [logoRect, sideRect] : [sideRect, logoRect];
      const halfWidth = cta.offsetWidth / 2;
      const min = first.right + DOCK_GAP + halfWidth;
      const max = second.left - DOCK_GAP - halfWidth;
      return (min > max ? (min + max) / 2 : Math.min(Math.max(center, min), max)) - center;
    }

    function measure() {
      const anchorRect = anchor.getBoundingClientRect();
      const navRect = navBar.getBoundingClientRect();
      const anchorDocumentCenter = anchorRect.top + scrollContainer.scrollTop + anchorRect.height / 2;
      // Dock on the nav controls' center line, not the bar's own center: on
      // notched phones the bar extends up under the status bar, so its box
      // center sits too high — under the clock/battery, where iOS swallows
      // taps.
      const sideRect = navBar.querySelector<HTMLElement>(".nav-bar-side")?.getBoundingClientRect();
      const dockTop =
        sideRect && sideRect.height > 0 ? sideRect.top + sideRect.height / 2 : navRect.top + navRect.height / 2;
      dockScrollTop = Math.max(anchorDocumentCenter - dockTop, 1);

      cta.style.setProperty("--wa-dock-top", `${dockTop}px`);
      const dockLeft = anchorRect.left + anchorRect.width / 2;
      cta.style.setProperty("--wa-dock-left", `${dockLeft}px`);
      cta.style.setProperty("--wa-dock-shift", `${getDockShift(dockLeft)}px`);

      const suffixEl = cta.querySelector<HTMLElement>(".hero-whatsapp-cta-label-suffix");
      if (suffixEl) cta.style.setProperty("--wa-suffix-width", `${suffixEl.scrollWidth}px`);
      const coreEl = cta.querySelector<HTMLElement>(".hero-whatsapp-cta-label-core");
      if (coreEl) cta.style.setProperty("--wa-core-width", `${coreEl.scrollWidth}px`);
      update();
    }

    function handleResize() {
      measure();
    }

    measure();
    scrollContainer.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", handleResize);

    // measure() writes the CTA's width variables, which can resize the
    // observed CTA row in the same frame; measuring right inside the observer
    // callback then makes the browser report a "ResizeObserver loop" error
    // (Safari did, in English). Measuring on the next frame avoids the loop.
    let resizeFrame = 0;
    const resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(handleResize);
    });
    resizeObserver.observe(navBar);
    resizeObserver.observe(anchor);
    // The hero's own size changes when anything above the button does (a text
    // that wraps differently, the photo), which moves the point it docks at.
    resizeObserver.observe(anchor.closest<HTMLElement>(".hero-banner") ?? anchor);

    return () => {
      scrollContainer.removeEventListener("scroll", update);
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      cancelAnimationFrame(resizeFrame);
      cta.classList.remove("is-docked");
      cta.style.removeProperty("--wa-shrink");
      cta.style.removeProperty("--wa-approach");
    };
    // The label's texts and the language change the button's width and place,
    // so they need a new measurement.
  }, [isAdmin, language, ctaCore, ctaSuffix]);

  // iPhones let the page be pulled past its ends, uncovering the plain page
  // background. While an end is on screen, <html> says so, and the background
  // takes that end's colour (see globals.css).
  useEffect(() => {
    const root = document.documentElement;
    const ends = [
      { element: document.querySelector(".hero-wave-top"), className: "home-at-top" },
      { element: document.querySelector(".footer-copyright"), className: "home-at-bottom" },
    ];
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const end = ends.find(({ element }) => element === entry.target);
        if (end) root.classList.toggle(end.className, entry.isIntersecting);
      }
    });
    for (const { element } of ends) if (element) observer.observe(element);

    return () => {
      observer.disconnect();
      for (const { className } of ends) root.classList.remove(className);
    };
  }, []);

  useEffect(() => {
    const glint = heroBadgeGlintRef.current!;
    if (!glint) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timerId: number | null = null;

    function prefersReducedMotion() {
      return reducedMotionQuery.matches || document.documentElement.classList.contains("a11y-reduce-motion");
    }

    function scheduleGlint(isInitial = false) {
      const minimumDelay = isInitial ? 900 : 2200;
      const randomRange = isInitial ? 1800 : 4000;

      timerId = window.setTimeout(() => {
        if (prefersReducedMotion()) return;

        glint.classList.add("is-sun-glinting");
        timerId = window.setTimeout(() => {
          glint.classList.remove("is-sun-glinting");
          scheduleGlint();
        }, 1450);
      }, minimumDelay + Math.random() * randomRange);
    }

    function resetGlint() {
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = null;
      glint.classList.remove("is-sun-glinting");
      if (!prefersReducedMotion()) scheduleGlint(true);
    }

    const classObserver = new MutationObserver(resetGlint);
    classObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    reducedMotionQuery.addEventListener("change", resetGlint);
    scheduleGlint(true);

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      reducedMotionQuery.removeEventListener("change", resetGlint);
      classObserver.disconnect();
      glint.classList.remove("is-sun-glinting");
    };
  }, []);

  // On narrow screens only the suffix gradually collapses; the core label
  // and WhatsApp icon remain visible after docking.
  const whatsappCta = (
    <a
      ref={ctaRef}
      className="btn-hero btn-hero-gold hero-whatsapp-cta"
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      <WhatsAppIcon size={18} />
      <span className="hero-whatsapp-cta-label">
        <span className="hero-whatsapp-cta-label-core">
          <Editable contentKey="whatsappCtaCore">{ctaCore}</Editable>
        </span>{" "}
        <span className="hero-whatsapp-cta-label-suffix">
          <Editable contentKey="whatsappCtaSuffix">{ctaSuffix}</Editable>
        </span>
      </span>
    </a>
  );

  return (
    <>
      <section className="hero-banner">
        <div className="hero-image-col">
          <div className="hero-image-placeholder-full">
            <EditableImage
              imageKey="heroProduct"
              fallbackSrc={heroProduct}
              alt={t("altHero")}
              fallbackVariants={HERO_VARIANTS}
              sizes={HERO_SIZES}
              style={{ objectFit: "contain" }}
              preload
              fetchPriority="high"
            />
          </div>
          <div className="hero-badge">
            <span ref={heroBadgeGlintRef} className="hero-badge-glint" aria-hidden="true" />
            <CrownIcon size={27} />
            <span>
              <Editable contentKey="heroBadgeLine1">{t("heroBadgeLine1")}</Editable>
              <br />
              <strong>
                <Editable contentKey="heroBadgeLine2">{t("heroBadgeLine2")}</Editable>
              </strong>
              <br />
              <Editable contentKey="heroBadgeLine3">{t("heroBadgeLine3")}</Editable>
            </span>
          </div>
        </div>

        {/* After the photo, so it lies over it without a z-index (see globals.css). */}
        <div className="hero-wave-top" aria-hidden="true" />

        <div className="hero-content">
          <h1>
            <span className="hero-eyebrow">
              <Editable contentKey="heroEyebrow">{t("heroEyebrow")}</Editable>
            </span>{" "}
            <Editable contentKey="heroTitleMain">{t("heroTitleMain")}</Editable>
            <br />
            <Editable contentKey="heroTitleLine2Prefix">{t("heroTitleLine2Prefix")}</Editable>{" "}
            <span className="text-gold">
              <Editable contentKey="heroTitleHighlight">{t("heroTitleHighlight")}</Editable>
            </span>
          </h1>

          <div className="hero-divider">
            <span className="hero-divider-line" />
            <HeartIcon size={18} className="hero-heart" />
            <span className="hero-divider-line" />
          </div>

          <p className="hero-description">
            <Editable contentKey="heroSubtitle">{t("heroSubtitle")}</Editable>
          </p>

          <div className="hero-cta-row">{whatsappCta}</div>

          <div className="hero-features-wrap">
            <div className="hero-features">
              {FEATURES.map(({ icon: FeatureIcon, key }) => (
                <div className="hero-feature" key={key}>
                  <FeatureIcon size={26} />
                  <span>
                    <Editable contentKey={key}>{t(key)}</Editable>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="hero-wave" aria-hidden="true" />
      </section>

      <BeforeAfter />
      <Services />
      <Reviews />
      <Contact />
      <Location />
      <Footer />
    </>
  );
}
