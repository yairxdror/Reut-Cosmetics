"use client";

import { useEffect, useRef } from "react";
import SiteLink from "@/components/SiteLink";
import serviceCard1 from "@/assets/images/service-card-1.webp";
import serviceCard2 from "@/assets/images/service-card-2.webp";
import serviceCard3 from "@/assets/images/service-card-3.webp";
import serviceCard4 from "@/assets/images/service-card-4.webp";
import eyebrowShaping from "@/assets/images/Eyebrow-shaping.webp";
import goldenFaceLineArt from "@/assets/images/golden-face-line-art.webp";
import luxuryMakeupBrush from "@/assets/images/luxury-makeup-brush.webp";
import magicPathImage from "@/assets/images/magic-path.webp";
import { useLanguage } from "@/context/LanguageContext";
import { BrowPenIcon, EyebrowIcon, GraduationCapIcon, LeafIcon, LipstickIcon } from "@/components/icons";
import Editable from "@/components/Editable";
import EditableImage from "@/components/EditableImage";
import QueuedImage from "@/components/QueuedImage";

function PermanentMakeupMagicTrail() {
  return (
    <div className="service-magic-trail" aria-hidden="true">
      <QueuedImage
        className="service-magic-trail-desktop"
        src={magicPathImage}
        alt=""
        fill
        sizes="(max-width: 860px) 0px, 1100px"
      />
      <QueuedImage
        className="service-magic-trail-mobile"
        src={magicPathImage}
        alt=""
        fill
        sizes="(max-width: 860px) 500px, 0px"
      />
    </div>
  );
}

// Desktop only: the trail's tail, which passes under the card's glass.
function PermanentMakeupMagicTrailUnder() {
  return (
    <div className="service-magic-trail service-magic-trail-under" aria-hidden="true">
      <QueuedImage
        className="service-magic-trail-desktop"
        src={magicPathImage}
        alt=""
        fill
        sizes="(max-width: 860px) 0px, 1100px"
      />
    </div>
  );
}

function GoldenFaceOutline() {
  return (
    <span className="service-golden-face" aria-hidden="true">
      <QueuedImage
        className="service-golden-face-image"
        src={goldenFaceLineArt}
        alt=""
        fill
        sizes="(max-width: 860px) 150px, 285px"
      />
      <QueuedImage
        className="service-golden-face-image service-golden-face-image-shimmer"
        src={goldenFaceLineArt}
        alt=""
        fill
        sizes="(max-width: 860px) 150px, 285px"
      />
    </span>
  );
}

// Each card's default image is the photo the admin last uploaded for it,
// copied into the code so the page shows it from the first paint instead of
// swapping it in once /api/content loads. A newer admin upload still takes
// over via imageKey.
const SERVICES = [
  { badgeIcon: GraduationCapIcon, titleKey: "service3Title" as const, altKey: "altCourses" as const, descKey: "service3Desc" as const, imageKey: "service3Image" as const, image: serviceCard3, href: "/courses" },
  { badgeIcon: BrowPenIcon, titleKey: "service1Title" as const, altKey: "altPermanentMakeup" as const, descKey: "service1Desc" as const, imageKey: "service1Image" as const, image: serviceCard1, href: "/permanent-makeup" },
  { badgeIcon: EyebrowIcon, titleKey: "service5Title" as const, altKey: "altEyebrowCard" as const, descKey: "service5Desc" as const, imageKey: "service5Image" as const, image: eyebrowShaping, href: "/eyebrow-design" },
  { badgeIcon: LipstickIcon, titleKey: "service2Title" as const, altKey: "altBridalMakeup" as const, descKey: "service2Desc" as const, imageKey: "service2Image" as const, image: serviceCard2, href: "/bridal-makeup" },
  { badgeIcon: LeafIcon, titleKey: "service4Title" as const, altKey: "altFacialWaxing" as const, descKey: "service4Desc" as const, imageKey: "service4Image" as const, image: serviceCard4, href: "/facial-waxing" },
];

// All the badge icons look the same size. The leaf fills less of its own
// frame than the others, so its frame is larger, with a finer line to match.
const BADGE_ICON = { size: 27 };
const LEAF_BADGE_ICON = { size: 34, strokeWidth: 1.35 };

// How far the bridal card's brush turns for each pixel scrolled, its angle
// when the card is in the middle of the screen (upright), and how far it may
// lean from there: lying any flatter, it would reach the text.
const BRUSH_DEGREES_PER_PIXEL = 0.07;
const BRUSH_MIDDLE_ANGLE = 25;
const BRUSH_MAX_TURN = 30;

export default function Services() {
  const { t } = useLanguage();
  const servicesSectionRef = useRef<HTMLElement>(null);
  const permanentMakeupCardRef = useRef<HTMLDivElement>(null);
  const bridalMakeupCardRef = useRef<HTMLDivElement>(null);
  const facialWaxCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = permanentMakeupCardRef.current;
    const bridalCard = bridalMakeupCardRef.current;
    const facialWaxCard = facialWaxCardRef.current;
    const scrollElement = card?.closest(".page-scroll") as HTMLElement | null;
    if (!card || !bridalCard || !facialWaxCard || !scrollElement) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animationFrameId: number | null = null;

    function updateRotation() {
      animationFrameId = null;
      const reduceMotion =
        reducedMotionQuery.matches || document.documentElement.classList.contains("a11y-reduce-motion");
      const scrollTop = reduceMotion ? 0 : scrollElement!.scrollTop;
      // The brush turns with the card's own way across the screen, so it always
      // has the same, upright pose when the card is in the middle.
      const cardBounds = bridalCard!.getBoundingClientRect();
      const pastMiddle = window.innerHeight / 2 - (cardBounds.top + cardBounds.height / 2);
      const brushTurn = Math.max(-BRUSH_MAX_TURN, Math.min(BRUSH_MAX_TURN, pastMiddle * BRUSH_DEGREES_PER_PIXEL));
      const brushAngle = reduceMotion ? 0 : BRUSH_MIDDLE_ANGLE + brushTurn;
      bridalCard!.style.setProperty("--bridal-brush-angle", `${brushAngle}deg`);
      const faceShinePosition = reduceMotion ? 50 : 66 - ((scrollTop * 0.0066) % 33);
      facialWaxCard!.style.setProperty("--face-shine-position", `${faceShinePosition}%`);
    }

    function queueRotationUpdate() {
      if (animationFrameId !== null) return;
      animationFrameId = requestAnimationFrame(updateRotation);
    }

    const classObserver = new MutationObserver(queueRotationUpdate);
    classObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    updateRotation();
    scrollElement.addEventListener("scroll", queueRotationUpdate, { passive: true });
    reducedMotionQuery.addEventListener("change", queueRotationUpdate);

    return () => {
      scrollElement.removeEventListener("scroll", queueRotationUpdate);
      reducedMotionQuery.removeEventListener("change", queueRotationUpdate);
      classObserver.disconnect();
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    };
  }, []);

  useEffect(() => {
    const section = servicesSectionRef.current;
    if (!section) return;

    const detailButtons = Array.from(section.querySelectorAll<HTMLElement>(".service-card-link"));
    if (detailButtons.length === 0) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timerId: number | null = null;
    let shuffledButtons: HTMLElement[] = [];

    function prefersReducedMotion() {
      return reducedMotionQuery.matches || document.documentElement.classList.contains("a11y-reduce-motion");
    }

    function clearGlints() {
      detailButtons.forEach((button) => button.classList.remove("is-sun-glinting"));
    }

    function nextButton() {
      if (shuffledButtons.length === 0) {
        shuffledButtons = [...detailButtons];
        for (let index = shuffledButtons.length - 1; index > 0; index -= 1) {
          const randomIndex = Math.floor(Math.random() * (index + 1));
          [shuffledButtons[index], shuffledButtons[randomIndex]] = [
            shuffledButtons[randomIndex],
            shuffledButtons[index],
          ];
        }
      }

      return shuffledButtons.pop();
    }

    function nextVisibleButton() {
      const visibleButtons = detailButtons.filter((button) => {
        const bounds = button.getBoundingClientRect();
        return bounds.bottom > 0 && bounds.top < window.innerHeight;
      });

      if (visibleButtons.length === 0) return nextButton();
      return visibleButtons[Math.floor(Math.random() * visibleButtons.length)];
    }

    function scheduleGlint(isInitial = false) {
      const minimumDelay = isInitial ? 900 : 1600;
      const randomRange = isInitial ? 1800 : 3000;
      const delay = minimumDelay + Math.random() * randomRange;

      timerId = window.setTimeout(() => {
        if (prefersReducedMotion()) return;

        const button = nextVisibleButton();
        if (!button) return;

        button.classList.add("is-sun-glinting");
        timerId = window.setTimeout(() => {
          button.classList.remove("is-sun-glinting");
          scheduleGlint();
        }, 1450);
      }, delay);
    }

    function resetGlints() {
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = null;
      clearGlints();
      if (!prefersReducedMotion()) scheduleGlint(true);
    }

    const classObserver = new MutationObserver(resetGlints);
    classObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    reducedMotionQuery.addEventListener("change", resetGlints);
    scheduleGlint(true);

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      reducedMotionQuery.removeEventListener("change", resetGlints);
      classObserver.disconnect();
      clearGlints();
    };
  }, []);

  return (
    <section className="services-section" ref={servicesSectionRef}>
      <h2 className="services-title" aria-label={`${t("servicesTitleKicker")} ${t("servicesTitleMain")}`}>
        <span className="services-title-kicker">
          <Editable contentKey="servicesTitleKicker">{t("servicesTitleKicker")}</Editable>
        </span>
        <span className="services-title-main">
          <Editable contentKey="servicesTitleMain">{t("servicesTitleMain")}</Editable>
        </span>
      </h2>
      <div className="services-grid">
        {SERVICES.map(({ badgeIcon: BadgeIcon, titleKey, altKey, descKey, imageKey, image, href }) => {
          const isPermanentMakeup = titleKey === "service1Title";
          const isBridalMakeup = titleKey === "service2Title";
          const isCourses = titleKey === "service3Title";
          const isFacialWax = titleKey === "service4Title";
          const cardClassName = [
            "service-card",
            isCourses ? "service-card-courses" : "",
            isPermanentMakeup ? "service-card-permanent" : "",
            isBridalMakeup ? "service-card-bridal" : "",
            isFacialWax ? "service-card-wax" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <div
              ref={
                isPermanentMakeup
                  ? permanentMakeupCardRef
                  : isBridalMakeup
                    ? bridalMakeupCardRef
                    : isFacialWax
                      ? facialWaxCardRef
                      : undefined
              }
              className={cardClassName}
              key={titleKey}
            >
              {isPermanentMakeup && (
                <>
                  <PermanentMakeupMagicTrailUnder />
                  <PermanentMakeupMagicTrail />
                </>
              )}
              {isFacialWax && <GoldenFaceOutline />}
              {isBridalMakeup && (
                <span className="service-bridal-brush" aria-hidden="true">
                  <QueuedImage src={luxuryMakeupBrush} alt="" fill sizes="310px" />
                </span>
              )}
              <div className="service-image">
                <EditableImage
                  imageKey={imageKey}
                  fallbackSrc={image}
                  alt={t(altKey)}
                  sizes="(max-width: 860px) 85vw, 540px"
                  className="service-image-photo"
                />
                <div className="service-badge">
                  <BadgeIcon {...(isFacialWax ? LEAF_BADGE_ICON : BADGE_ICON)} />
                </div>
              </div>
              <div className="service-card-body">
                <h3 className="service-card-title">
                  <Editable contentKey={titleKey}>{t(titleKey)}</Editable>
                </h3>
                <p className="service-card-desc">
                  <Editable contentKey={descKey}>{t(descKey)}</Editable>
                </p>
                <SiteLink className="service-card-link" href={href}>
                  <Editable contentKey="detailsLink" interceptAncestorClick={false}>
                    {t("detailsLink")}
                  </Editable>
                </SiteLink>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
