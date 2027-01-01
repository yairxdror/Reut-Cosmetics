"use client";

import { useState, type FormEvent } from "react";
import { useLanguage, type TranslationKey } from "@/context/LanguageContext";
import { FacebookIcon, InstagramIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { FACEBOOK_URL, PHONE_TEL_URL, INSTAGRAM_URL, whatsappUrl } from "@/lib/contact";
import Editable from "@/components/Editable";
import TieredTitle from "@/components/TieredTitle";

const SERVICE_OPTIONS: TranslationKey[] = ["service1Title", "service2Title", "service3Title", "service4Title"];

// This form only opens WhatsApp on the visitor's own device, nothing reaches
// the server, so its fields are limited here alone. Letters of any language
// with what goes between them ("אל-עלי", "O'Brien").
const NAME_INVALID_CHARS = /[^\p{L}\p{M}\s'’׳"״.־-]/gu;
const MAX_NAME_LENGTH = 100;

export default function Contact() {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [service, setService] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError(t("consultationNameRequired"));
      return;
    }
    if (name.trim().length < 2) {
      setError(t("consultationNameTooShort"));
      return;
    }
    if (!service) {
      setError(t("consultationServiceRequired"));
      return;
    }
    setError("");

    // No phone number: WhatsApp already shows the sender's.
    const lines = [
      `${t("consultationWhatsappMessage")} ${name.trim()}.`,
      `${t("consultationWhatsappClosingWithService")} ${service}`,
    ];

    window.open(whatsappUrl(lines.join("\n")), "_blank", "noopener,noreferrer");
  }

  return (
    <section className="contact-section">
      <TieredTitle contentKey="contactSectionTitle" className="contact-title" />
      <div className="contact-card">
        <form className="consultation-bar" onSubmit={handleSubmit}>
          <div className="consultation-fields">
            <input
              type="text"
              name="name"
              autoComplete="name"
              maxLength={MAX_NAME_LENGTH}
              className="consultation-input"
              placeholder={t("consultationNamePlaceholder")}
              aria-label={t("consultationNamePlaceholder")}
              value={name}
              onChange={(event) => setName(event.target.value.replace(NAME_INVALID_CHARS, ""))}
            />
            <select
              className="consultation-input consultation-select"
              aria-label={t("consultationServicePlaceholder")}
              value={service}
              onChange={(event) => setService(event.target.value)}
            >
              <option value="" disabled hidden>
                {t("consultationServicePlaceholder")}
              </option>
              {SERVICE_OPTIONS.map((key) => (
                <option key={key} value={t(key)}>
                  {t(key)}
                </option>
              ))}
            </select>
            <button type="submit" className="btn-hero btn-hero-gold consultation-submit">
              <WhatsAppIcon size={20} />
              <Editable contentKey="consultationSubmit">{t("consultationSubmit")}</Editable>
            </button>
          </div>
          {error && <p className="form-error consultation-error" role="alert">{error}</p>}
        </form>
      </div>

      <div className="contact-buttons">
        <a className="contact-link" href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer">
          <FacebookIcon size={18} />
          <span className="contact-button-label-desktop">
            <Editable contentKey="facebookCta">{t("facebookCta")}</Editable>
          </span>
          <span className="contact-button-label-mobile">
            <Editable contentKey="facebookCtaMobile">{t("facebookCtaMobile")}</Editable>
          </span>
        </a>
        <a className="contact-link" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
          <InstagramIcon size={18} />
          <span className="contact-button-label-desktop">
            <Editable contentKey="instagramCta">{t("instagramCta")}</Editable>
          </span>
          <span className="contact-button-label-mobile">
            <Editable contentKey="instagramCtaMobile">{t("instagramCtaMobile")}</Editable>
          </span>
        </a>
        <a className="contact-link" href={PHONE_TEL_URL}>
          <PhoneIcon size={18} />
          <span className="contact-button-label-desktop">
            <Editable contentKey="phoneCta">{t("phoneCta")}</Editable>
          </span>
          <span className="contact-button-label-mobile">
            <Editable contentKey="phoneCtaMobile">{t("phoneCtaMobile")}</Editable>
          </span>
        </a>
      </div>
    </section>
  );
}
