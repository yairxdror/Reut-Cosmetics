"use client";

import serviceCard2 from "@/assets/images/service-card-2.webp";
import luxuryMakeupBrush from "@/assets/images/luxury-makeup-brush.webp";
import { useLanguage } from "@/context/LanguageContext";
import { WHATSAPP_URL } from "@/lib/contact";
import ClinicLine from "@/components/ClinicLine";
import Editable from "@/components/Editable";
import EditableImage from "@/components/EditableImage";
import QueuedImage from "@/components/QueuedImage";
import { HeartIcon, WhatsAppIcon } from "@/components/icons";

const TAILORED_TO = ["bmTailored1", "bmTailored2", "bmTailored3"] as const;

// The bridal and evening makeup page: a wide photo with an invitation-style
// card over its edge, then a dark "evening" band. Its title, short
// text and photo start out the same as the home page's service card (see
// Services), but each is edited on its own.
export default function BridalMakeup() {
  const { t } = useLanguage();

  return (
    <article>
      <div className="bm-photo">
        <EditableImage
          imageKey="bmPageImage"
          fallbackSrc={serviceCard2}
          alt={t("altBridalMakeup")}
          // Phones show a tall crop of the wide photo, so it is drawn about
          // twice as wide as the screen there.
          sizes="(max-width: 700px) 200vw, (max-width: 1128px) 100vw, 1080px"
          className="bm-photo-image"
          // The largest thing on screen when the page opens, so it shouldn't
          // wait behind lazy loading.
          loading="eager"
        />
      </div>

      <section className="bm-card">
        <h1 className="bm-title">
          <Editable contentKey="bmPageTitle">{t("bmPageTitle")}</Editable>
        </h1>
        <p className="bm-lead">
          <Editable contentKey="bmPageLead">{t("bmPageLead")}</Editable>
        </p>
        <div className="hero-divider" aria-hidden="true">
          <span className="hero-divider-line" />
          <HeartIcon className="hero-heart" size={18} />
          <span className="hero-divider-line" />
        </div>
        <p className="bm-text">
          <Editable contentKey="service2Detail">{t("service2Detail")}</Editable>
        </p>
        <a className="btn-hero btn-hero-gold" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon size={18} />
          {t("whatsappCta")}
        </a>
        <ClinicLine />
      </section>

      {/* One sentence, set line by line. */}
      <section className="bm-evening">
        <div className="bm-evening-inner">
          <div className="bm-evening-text">
            <p className="bm-evening-line">
              <Editable contentKey="bmTailoredIntro">{t("bmTailoredIntro")}</Editable>
            </p>
            <ul className="bm-evening-list">
              {TAILORED_TO.map((key) => (
                <li key={key}>
                  <Editable contentKey={key}>{t(key)}</Editable>
                </li>
              ))}
            </ul>
            <p className="bm-evening-line">
              <Editable contentKey="bmTailoredResult">{t("bmTailoredResult")}</Editable>
            </p>
          </div>
          <span className="bm-brush" aria-hidden="true">
            <QueuedImage src={luxuryMakeupBrush} alt="" fill sizes="(max-width: 700px) 240px, 400px" />
          </span>
        </div>
      </section>
    </article>
  );
}
