"use client";

import serviceCard4 from "@/assets/images/service-card-4.webp";
import { useLanguage } from "@/context/LanguageContext";
import { WHATSAPP_URL } from "@/lib/contact";
import ClinicLine from "@/components/ClinicLine";
import Editable from "@/components/Editable";
import EditableImage from "@/components/EditableImage";
import { WhatsAppIcon } from "@/components/icons";

// Where each one points on the drawing is set in globals.css (.fw-area-…).
const AREAS = [
  { key: "fwAreaBrows", className: "fw-area-brows" },
  { key: "fwAreaLip", className: "fw-area-lip" },
  { key: "fwAreaChin", className: "fw-area-chin" },
  { key: "fwAreaCheeks", className: "fw-area-cheeks" },
] as const;

// The facial waxing page: a drawn face with a fine line to each area the
// treatment suits, like an old anatomy plate, then the photo beside one large
// sentence. Its title, short text and photo start out the same as the home page's
// service card (see Services), but each is edited on its own.
export default function FacialWaxing() {
  const { t } = useLanguage();

  return (
    <article className="fw-page">
      <section className="fw-map">
        <div className="fw-map-inner">
          <div className="fw-head">
            <h1 className="fw-title">
              <Editable contentKey="fwPageTitle">{t("fwPageTitle")}</Editable>
            </h1>
            <p className="fw-lead">
              <Editable contentKey="fwPageLead">{t("fwPageLead")}</Editable>
            </p>
          </div>

          <div className="fw-face-area">
            <div className="fw-face">
              <span className="fw-face-drawing" aria-hidden="true" />
              <ul aria-label={t("fwAreasLabel")}>
                {AREAS.map(({ key, className }) => (
                  <li className={`fw-area ${className}`} key={key}>
                    <span className="fw-area-name">
                      <Editable contentKey={key}>{t(key)}</Editable>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="fw-body">
            <p>
              <Editable contentKey="service4Detail">{t("service4Detail")}</Editable>
            </p>
            <a className="btn-hero fw-cta" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon size={18} />
              {t("whatsappCta")}
            </a>
          </div>
        </div>
      </section>

      <section className="fw-care">
        <div className="fw-photo">
          <EditableImage
            imageKey="fwPageImage"
            fallbackSrc={serviceCard4}
            alt={t("altFacialWaxing")}
            sizes="(max-width: 760px) 100vw, 50vw"
            className="fw-photo-image"
          />
        </div>
        <div className="fw-care-text">
          <p>
            <Editable contentKey="fwCare">{t("fwCare")}</Editable>
          </p>
          <ClinicLine />
        </div>
      </section>
    </article>
  );
}
