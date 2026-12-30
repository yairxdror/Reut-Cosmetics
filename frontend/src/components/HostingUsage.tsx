"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import type { TranslationKey } from "@/translations/he";
import { getAdminToken, isAdminLoggedIn } from "@/lib/adminAuth";
import { UnauthorizedError } from "@/lib/api";
import { fetchHostingUsage, LiveOnlyError, type HostingMonthCost, type HostingUsage, type HostingUsageItem } from "@/lib/hostingUsage";
import EditPopover from "@/components/EditPopover";
import { ServerIcon } from "@/components/icons";
import Spinner from "@/components/Spinner";

const BILLING_URL = "https://console.cloud.google.com/billing";

const ITEM_LABEL_KEYS: Record<string, TranslationKey> = {
  requests: "adminHostingRequests",
  serverTime: "adminHostingServerTime",
  transfer: "adminHostingTransfer",
  siteStorage: "adminHostingSiteStorage",
  databaseReads: "adminHostingDatabaseReads",
  serverStorage: "adminHostingServerStorage",
};

const PER_LABEL_KEYS = { month: "adminHostingPerMonth", day: "adminHostingPerDay" } as const;

type Translate = (key: TranslationKey) => string;

// 1.12 GB, 279 MB, 10 min, 50 hours or a plain count.
function formatAmount(value: number, unit: HostingUsageItem["unit"], t: Translate, locale: string) {
  const number = (amount: number, maximumFractionDigits = 0) => amount.toLocaleString(locale, { maximumFractionDigits });
  if (unit === "bytes") {
    const gigabytes = value / 2 ** 30;
    return gigabytes >= 1
      ? `${number(gigabytes, 1)} ${t("adminHostingGigabytes")}`
      : `${number(value / 2 ** 20)} ${t("adminHostingMegabytes")}`;
  }
  if (unit === "seconds") {
    return value >= 3600
      ? `${number(value / 3600, 1)} ${t("adminHostingHours")}`
      : `${number(value / 60)} ${t("adminHostingMinutes")}`;
  }
  return number(value);
}

function MonthCost({ label, cost, currency, locale }: { label: string; cost: HostingMonthCost; currency: string; locale: string }) {
  const [year, month] = cost.month.split("-").map(Number);
  const monthName = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(locale, {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  });
  return (
    <div className="hosting-cost">
      <dt>
        {label}
        <span className="hosting-cost-month">{monthName}</span>
      </dt>
      <dd>{cost.amount.toLocaleString(locale, { style: "currency", currency })}</dd>
    </div>
  );
}

// Loads when the window opens; closing it cancels a load still on its way.
function HostingUsageDetails() {
  const { t, language } = useLanguage();
  const locale = language === "he" ? "he-IL" : "en-US";
  const router = useRouter();
  const [usage, setUsage] = useState<HostingUsage | null>(null);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);

  useEffect(() => {
    const token = isAdminLoggedIn() ? getAdminToken() : null;
    if (!token) {
      router.replace("/login");
      return;
    }
    const controller = new AbortController();
    fetchHostingUsage(token, controller.signal)
      .then(setUsage)
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error instanceof UnauthorizedError) router.replace("/login");
        else setErrorKey(error instanceof LiveOnlyError ? "adminHostingLiveOnly" : "adminHostingError");
      });
    return () => controller.abort();
  }, [router]);

  if (errorKey) return <p className="admin-status hosting-status">{t(errorKey)}</p>;
  if (!usage) {
    return (
      <div className="admin-status hosting-status">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      <table className="visits-table hosting-table">
        <thead>
          <tr>
            <th scope="col">{t("adminHostingItem")}</th>
            <th scope="col">{t("adminHostingUsed")}</th>
            <th scope="col">{t("adminHostingFree")}</th>
          </tr>
        </thead>
        <tbody>
          {usage.items.map((item) => (
            <tr key={item.id}>
              <th scope="row">{ITEM_LABEL_KEYS[item.id] ? t(ITEM_LABEL_KEYS[item.id]) : item.id}</th>
              <td>
                {formatAmount(item.used, item.unit, t, locale)}
                {item.busiestDay !== undefined && (
                  <span className="hosting-busiest-day">
                    {t("adminHostingBusiestDay")} {formatAmount(item.busiestDay, item.unit, t, locale)}
                  </span>
                )}
              </td>
              <td>
                {formatAmount(item.free, item.unit, t, locale)}
                {item.per && ` ${t(PER_LABEL_KEYS[item.per])}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="visits-card-title hosting-costs-title">{t("adminHostingCostTitle")}</h3>
      <dl className="hosting-costs">
        <MonthCost label={t("adminHostingCurrentMonth")} cost={usage.costs.current} currency={usage.currency} locale={locale} />
        <MonthCost label={t("adminHostingPreviousMonth")} cost={usage.costs.previous} currency={usage.currency} locale={locale} />
      </dl>
      <p className="hosting-note">
        {t("adminHostingCostNote")}{" "}
        <a href={BILLING_URL} target="_blank" rel="noopener noreferrer">
          {t("adminHostingBillingLink")}
        </a>
      </p>
    </>
  );
}

// The admin dashboard's button for the server and storage window.
export default function HostingUsageButton() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button type="button" className="btn-glass-thin" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <ServerIcon size={17} />
        {t("adminHostingTitle")}
      </button>
      {open && (
        <EditPopover title={t("adminHostingTitle")} onClose={close}>
          <HostingUsageDetails />
        </EditPopover>
      )}
    </>
  );
}
