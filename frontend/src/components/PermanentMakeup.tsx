"use client";

import Link from "next/link";
import serviceCard1 from "@/assets/images/service-card-1.webp";
import { useLanguage } from "@/context/LanguageContext";
import { WHATSAPP_URL } from "@/lib/contact";
import Editable from "@/components/Editable";
import EditableImage from "@/components/EditableImage";
import TieredTitle from "@/components/TieredTitle";
import { BookOpenIcon, QuestionIcon, WhatsAppIcon } from "@/components/icons";

const STEPS = [
  { titleKey: "pmStep1Title", textKey: "pmStep1Text" },
  { titleKey: "pmStep2Title", textKey: "pmStep2Text" },
  { titleKey: "pmStep3Title", textKey: "pmStep3Text" },
] as const;

const READ_MORE = [
  { href: "/faq", key: "faq", icon: QuestionIcon },
  { href: "/care-instructions", key: "careInstructions", icon: BookOpenIcon },
] as const;

// The permanent makeup page. Its title, short text and photo start out the same
// as the home page's service card (see Services), but each is edited on its own.
export default function PermanentMakeup() {
  const { t } = useLanguage();

  return (
    <article className="pm-page">
      <section className="pm-hero">
        <div className="pm-hero-head">
          <TieredTitle as="h1" contentKey="pmPageTitle" className="pm-title" />
          <p className="pm-lead">
            <Editable contentKey="pmPageLead">{t("pmPageLead")}</Editable>
          </p>
        </div>
        <div className="pm-photo-frame">
          <div className="pm-photo">
            <EditableImage
              imageKey="pmPageImage"
              fallbackSrc={serviceCard1}
              alt={t("pmPageTitle")}
              sizes="(max-width: 860px) 270px, 420px"
              className="pm-photo-image"
              // The largest thing on screen when the page opens, so it
              // shouldn't wait behind lazy loading.
              loading="eager"
            />
          </div>
        </div>
        <div className="pm-hero-body">
          <p>
            <Editable contentKey="service1Detail">{t("service1Detail")}</Editable>
          </p>
          <a className="btn-hero btn-hero-gold" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={18} />
            {t("whatsappCta")}
          </a>
        </div>
      </section>

      <section className="pm-process">
        <TieredTitle contentKey="pmStepsTitle" className="pm-title pm-process-title" />
        <ol className="pm-steps">
          {STEPS.map(({ titleKey, textKey }, index) => (
            <li className="pm-step" key={titleKey}>
              <span className="pm-step-number" aria-hidden="true">
                {index + 1}
              </span>
              <h3 className="pm-step-title">
                <Editable contentKey={titleKey}>{t(titleKey)}</Editable>
              </h3>
              <p className="pm-step-text">
                <Editable contentKey={textKey}>{t(textKey)}</Editable>
              </p>
            </li>
          ))}
        </ol>
      </section>

      <nav className="pm-more" aria-label={t("menuInfoTitle")}>
        {READ_MORE.map(({ href, key, icon: LinkIcon }) => (
          <Link className="pm-more-link" href={href} key={href}>
            <LinkIcon size={24} />
            {t(key)}
          </Link>
        ))}
      </nav>
    </article>
  );
}
