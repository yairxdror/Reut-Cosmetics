"use client";

import courseMicroblading from "@/assets/images/course-microblading.webp";
import eyebrowShaping from "@/assets/images/Eyebrow-shaping.webp";
import { useLanguage } from "@/context/LanguageContext";
import { WHATSAPP_URL } from "@/lib/contact";
import Editable from "@/components/Editable";
import EditableImage from "@/components/EditableImage";
import { HeartIcon, WhatsAppIcon } from "@/components/icons";

/* Background decoration: a graduation cap for each course, one on its own and one
   resting on a rolled diploma. */
function StandingCap() {
  return (
    <svg className="pc-cap" viewBox="6 18 108 79" aria-hidden="true">
      <path d="M30 53v23c0 8 13.5 13 30 13s30-5 30-13V53L60 66Z" fill="currentColor" fillOpacity=".14" />
      <path d="M60 20 112 43 60 66 8 43Z" fill="currentColor" fillOpacity=".28" />
      <ellipse cx="60" cy="43" rx="4" ry="2" fill="currentColor" />
      <path d="M60 43c16 1 30 3 41 7v24" />
      <path d="M98 74h6l3 19c-4 2-8 2-12 0Z" fill="currentColor" fillOpacity=".28" />
      <path d="M99.6 81 98.5 93.5M102.4 81l1.1 12.5" />
    </svg>
  );
}

function DiplomaCap() {
  return (
    <svg className="pc-cap pc-cap-diploma" viewBox="10 4 122 112" aria-hidden="true">
      <g transform="rotate(-9 74 96)">
        <path d="M26 86h92c5 0 7 4 7 9.5s-2 9.5-7 9.5H26Z" fill="var(--color-cream)" />
        <ellipse cx="26" cy="95.5" rx="5.5" ry="9.5" fill="var(--color-gold-light)" />
        <path d="M26 90.5c3 0 3.5 9 .5 9.5-2.5 0-2.8-5-.8-5.5" />
        <path d="M70 86h9v19h-9Z" fill="var(--color-gold-light)" />
        <path d="M74 96c-5-7-14-8-14-3s9 6 14 3c5-7 14-8 14-3s-9 6-14 3ZM73 97l-7 15 5-1.5 2 4 3-14M75.5 97l8 14.5-5-1-2 4-3-14" fill="var(--color-gold-light)" />
        <circle cx="74.5" cy="96" r="2.8" fill="currentColor" />
      </g>
      <g transform="rotate(-5 71 45) translate(0 -4)">
        <path d="M41 50v21c0 7.5 13 12.5 30 12.5s30-5 30-12.5V50Z" fill="var(--color-cream)" />
        <path d="M41 63c0 7.5 13 12.5 30 12.5s30-5 30-12.5" />
        <path d="M13 38v4l58 25 58-25v-4L71 63Z" fill="var(--color-cream)" />
        <path d="M71 13 129 38 71 63 13 38Z" fill="var(--color-gold-light)" />
        <path d="M71 19.5 114 38 71 56.5 28 38Z" strokeWidth=".8" opacity=".6" />
        <path d="M71 38c-14 .5-32 2-43 6.5-2 .8-3 2-3 4V66" />
        <ellipse cx="71" cy="38" rx="4.2" ry="2.3" fill="currentColor" />
        <circle cx="25" cy="68" r="2.6" fill="currentColor" />
        <path d="M22.8 70.5h4.4l3.3 17c-3.6 1.7-7.4 1.7-11 0Z" fill="var(--color-gold-light)" />
        <path d="M24 74.5 22.8 87.5M26 74.5l1.2 13" strokeWidth="1" />
      </g>
    </svg>
  );
}

const PRIVATE_COURSES = [
  {
    titleKey: "pcCourse1Title" as const,
    descKey: "pcCourse1Desc" as const,
    imageKey: "pcCourse1Image" as const,
    image: courseMicroblading,
    Cap: StandingCap,
    methodsLabelKey: "pcCourse1MethodsLabel" as const,
    methodKeys: ["pcCourse1Method1", "pcCourse1Method2", "pcCourse1Method3"] as const,
  },
  {
    titleKey: "pcCourse2Title" as const,
    descKey: "pcCourse2Desc" as const,
    imageKey: "pcCourse2Image" as const,
    image: eyebrowShaping,
    Cap: DiplomaCap,
  },
];

export default function PrivateCourses() {
  const { t } = useLanguage();

  return (
    <section className="private-courses-section">
      <p className="private-courses-intro">
        <Editable contentKey="privateCoursesIntro">{t("privateCoursesIntro")}</Editable>
      </p>
      <div className="hero-divider" aria-hidden="true">
        <span className="hero-divider-line" />
        <HeartIcon className="hero-heart" size={18} />
        <span className="hero-divider-line" />
      </div>
      <div className="pc-list">
        {PRIVATE_COURSES.map(({ titleKey, descKey, imageKey, image, Cap, methodsLabelKey, methodKeys }, index) => (
          <div
            className={`pc-card ${index % 2 === 1 ? "pc-card-flip" : ""}`}
            key={titleKey}
          >
            <div className="pc-card-image">
              <EditableImage
                imageKey={imageKey}
                fallbackSrc={image}
                alt={t(titleKey)}
                sizes="(max-width: 860px) 320px, 420px"
                className="pc-card-photo"
                // The first card's photo is the largest thing on screen when
                // the page opens, so it shouldn't wait behind lazy loading.
                loading={index === 0 ? "eager" : undefined}
              />
            </div>
            <div className="pc-card-content">
              <Cap />
              <h2 className="pc-card-title">
                <Editable contentKey={titleKey}>{t(titleKey)}</Editable>
              </h2>
              <p className="pc-card-desc">
                <Editable contentKey={descKey}>{t(descKey)}</Editable>
              </p>
              {methodKeys && (
                <>
                  <p className="pc-card-methods-label">
                    <Editable contentKey={methodsLabelKey!}>{t(methodsLabelKey!)}</Editable>
                  </p>
                  <ol className="pc-card-methods">
                    {methodKeys.map((methodKey) => (
                      <li key={methodKey}>
                        <Editable contentKey={methodKey}>{t(methodKey)}</Editable>
                      </li>
                    ))}
                  </ol>
                </>
              )}
              <a className="btn-hero btn-hero-gold" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon size={18} />
                {t("whatsappCta")}
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
