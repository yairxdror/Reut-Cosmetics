"use client";

import SiteLink from "@/components/SiteLink";
import { useLanguage } from "@/context/LanguageContext";
import { LocationPinIcon } from "@/components/icons";

// Where the clinic is, under the button of each service page; leads to the map
// on the home page.
export default function ClinicLine() {
  const { t } = useLanguage();
  return (
    <p className="clinic-line">
      <SiteLink href="/#location">
        <LocationPinIcon size={16} />
        <span>
          {t("clinicLineLabel")} {t("locationAddress")}
        </span>
      </SiteLink>
    </p>
  );
}
