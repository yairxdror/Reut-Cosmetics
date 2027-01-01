"use client";

import SiteLink from "@/components/SiteLink";
import serviceCard4 from "@/assets/images/service-card-4.webp";
import { useLanguage } from "@/context/LanguageContext";
import { WHATSAPP_URL } from "@/lib/contact";
import ClinicLine from "@/components/ClinicLine";
import Editable from "@/components/Editable";
import EditableImage from "@/components/EditableImage";
import TieredTitle from "@/components/TieredTitle";
import { BrowPenIcon, LeafIcon, WhatsAppIcon } from "@/components/icons";

const OPTIONS = [
  { titleKey: "ebOption1Title", textKey: "ebOption1Text" },
  { titleKey: "ebOption2Title", textKey: "ebOption2Text" },
  { titleKey: "ebOption3Title", textKey: "ebOption3Text" },
] as const;

const READ_MORE = [
  { href: "/facial-waxing", key: "service4Title", icon: LeafIcon },
  { href: "/permanent-makeup", key: "service1Title", icon: BrowPenIcon },
] as const;

// The eyebrow design page, built like the permanent makeup one (PermanentMakeup)
// and in its styles: what shaping with wax does, and when permanent makeup
// suits better.
export default function EyebrowDesign() {
  const { t } = useLanguage();

  return (
    <article className="pm-page">
      <section className="pm-hero">
        <div className="pm-hero-head">
          <TieredTitle as="h1" contentKey="ebPageTitle" className="pm-title" />
          <p className="pm-lead">
            <Editable contentKey="ebPageLead">{t("ebPageLead")}</Editable>
          </p>
        </div>
        <div className="pm-photo-frame">
          <div className="pm-photo">
            <EditableImage
              imageKey="ebPageImage"
              fallbackSrc={serviceCard4}
              alt={t("altEyebrowDesign")}
              sizes="(max-width: 860px) 270px, 420px"
              className="pm-photo-image"
              loading="eager"
            />
          </div>
        </div>
        <div className="pm-hero-body">
          <p>
            <Editable contentKey="ebDetail">{t("ebDetail")}</Editable>
          </p>
          <a className="btn-hero btn-hero-gold" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={18} />
            {t("whatsappCta")}
          </a>
          <ClinicLine />
        </div>
      </section>

      <section className="pm-process">
        <TieredTitle contentKey="ebOptionsTitle" className="pm-title pm-process-title" />
        <ul className="pm-steps pm-steps-plain">
          {OPTIONS.map(({ titleKey, textKey }) => (
            <li className="pm-step" key={titleKey}>
              <h3 className="pm-step-title">
                <Editable contentKey={titleKey}>{t(titleKey)}</Editable>
              </h3>
              <p className="pm-step-text">
                <Editable contentKey={textKey}>{t(textKey)}</Editable>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <nav className="pm-more" aria-label={t("menuInfoTitle")}>
        {READ_MORE.map(({ href, key, icon: LinkIcon }) => (
          <SiteLink className="pm-more-link" href={href} key={href}>
            <LinkIcon size={24} />
            {t(key)}
          </SiteLink>
        ))}
      </nav>
    </article>
  );
}
