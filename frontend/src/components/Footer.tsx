"use client";

import { useSyncExternalStore } from "react";
import SiteLink from "@/components/SiteLink";
import { useLanguage } from "@/context/LanguageContext";
import Editable from "@/components/Editable";
import EditableImage from "@/components/EditableImage";
import logo from "@/assets/images/logo.webp";
import { WhatsAppIcon, PhoneIcon, InstagramIcon, FacebookIcon, LocationPinIcon } from "@/components/icons";
import { PHONE_TEL_URL, INSTAGRAM_URL, FACEBOOK_URL, whatsappUrl } from "@/lib/contact";

// The year comes from the visitor's own date each time the page loads. The
// pages are built ahead of time, so the built text has none: it could be last
// year's by the time someone opens it.
const neverChanges = () => () => {};
const currentYear = () => String(new Date().getFullYear());
const noYear = () => "";

export default function Footer() {
  const { t } = useLanguage();
  const year = useSyncExternalStore(neverChanges, currentYear, noYear);

  return (
    <footer className="site-footer">
      <div className="footer-columns">
        <div className="footer-col footer-links-col">
          <SiteLink href="/faq" className="footer-nav-link">
            {t("faq")}
          </SiteLink>
          <SiteLink href="/care-instructions" className="footer-nav-link">
            {t("careInstructions")}
          </SiteLink>
          <SiteLink href="/courses" className="footer-nav-link">
            {t("privateCourses")}
          </SiteLink>
        </div>

        <div className="footer-col footer-links-col">
          <SiteLink href="/privacy-policy" className="footer-nav-link">
            {t("privacyPolicy")}
          </SiteLink>
          <SiteLink href="/terms" className="footer-nav-link">
            {t("termsOfUse")}
          </SiteLink>
          <SiteLink href="/accessibility" className="footer-nav-link">
            {t("accessibility")}
          </SiteLink>
        </div>

        {/* A Link, not a plain <a>: otherwise going to another page and back
            leaves the wrong page on screen. A repeated tap doesn't scroll
            by itself (the address is already #location), hence onClick. */}
        <SiteLink
          className="footer-col footer-location-link"
          href="#location"
          onClick={() => document.getElementById("location")?.scrollIntoView()}
        >
          <h3 className="footer-col-title">
            <Editable contentKey="locationTitle">{t("locationTitle")}</Editable>
            <LocationPinIcon size={16} />
          </h3>
          <p className="footer-hours-line">
            <Editable contentKey="locationAddress">{t("locationAddress")}</Editable>
          </p>
        </SiteLink>

        <div className="footer-col footer-socials">
          <a className="footer-social-item" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            <span className="footer-social-btn">
              <InstagramIcon size={16} />
            </span>
            <span className="footer-social-caption">
              <Editable contentKey="instagramHandle">{t("instagramHandle")}</Editable>
            </span>
          </a>
          <a className="footer-social-item" href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
            <span className="footer-social-btn">
              <FacebookIcon size={16} />
            </span>
            <span className="footer-social-caption">
              <Editable contentKey="facebookName">{t("facebookName")}</Editable>
            </span>
          </a>
          <a className="footer-social-item" href={whatsappUrl()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
            <span className="footer-social-btn">
              <WhatsAppIcon size={16} />
            </span>
            <span className="footer-social-caption">
              <Editable contentKey="whatsappDisplayNumber">{t("whatsappDisplayNumber")}</Editable>
            </span>
          </a>
          <a className="footer-social-item" href={PHONE_TEL_URL} aria-label={t("ariaPhone")}>
            <span className="footer-social-btn">
              <PhoneIcon size={16} />
            </span>
            <span className="footer-social-caption">
              <Editable contentKey="phoneDisplayNumber">{t("phoneDisplayNumber")}</Editable>
            </span>
          </a>
        </div>

        <div className="footer-col footer-col-brand">
          <span className="footer-logo-frame">
            <EditableImage
              imageKey="logo"
              fallbackSrc={logo}
              alt="Reut Yakobi"
              sizes="40px"
              style={{ objectFit: "contain" }}
              editable={false}
            />
          </span>
          <div className="footer-brand-text">
            <span className="footer-brand-main">
              <Editable contentKey="brandNameMain" editable={false}>
                {t("brandNameMain")}
              </Editable>
            </span>
            <span className="footer-brand-sub">
              <Editable contentKey="brandNameSub" editable={false}>
                {t("brandNameSub")}
              </Editable>
            </span>
          </div>
        </div>
      </div>

      <p className="footer-copyright">
        <Editable contentKey="footerRights" editable={false}>
          {t("footerRights").replace("{year}", year)}
        </Editable>
        <span className="footer-credit">
          <Editable contentKey="developedBy" editable={false}>
            {t("developedBy")}
          </Editable>
        </span>
      </p>
    </footer>
  );
}
