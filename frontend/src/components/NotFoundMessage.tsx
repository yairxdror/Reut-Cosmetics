"use client";

import SiteLink from "@/components/SiteLink";
import { useLanguage } from "@/context/LanguageContext";

export default function NotFoundMessage() {
  const { t } = useLanguage();
  return (
    <section className="not-found">
      <h1 className="text-gold">{t("notFoundTitle")}</h1>
      <p>{t("notFoundText")}</p>
      <SiteLink href="/" className="btn btn-black">
        {t("ariaGoHome")}
      </SiteLink>
    </section>
  );
}
