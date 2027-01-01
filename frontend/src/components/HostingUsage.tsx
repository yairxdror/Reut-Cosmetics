"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import type { TranslationKey } from "@/translations/he";
import { clearAdminToken, getAdminToken, isAdminLoggedIn } from "@/lib/adminAuth";
import { UnauthorizedError } from "@/lib/api";
import {
  fetchHostingUsage,
  LiveOnlyError,
  type HostingMonthCost,
  type HostingUnit,
  type HostingUsage,
  type HostingUsageItem,
} from "@/lib/hostingUsage";
import Spinner from "@/components/Spinner";

const BILLING_URL = "https://console.cloud.google.com/billing";

const GROUP_LABEL_KEYS: Record<string, TranslationKey> = {
  server: "adminHostingGroupServer",
  database: "adminHostingGroupDatabase",
  site: "adminHostingGroupSite",
};

const ITEM_LABEL_KEYS: Record<string, TranslationKey> = {
  requests: "adminHostingRequests",
  serverTime: "adminHostingServerTime",
  serverMemory: "adminHostingServerMemory",
  serverTraffic: "adminHostingServerTraffic",
  serverStorage: "adminHostingServerStorage",
  builds: "adminHostingBuilds",
  logs: "adminHostingLogs",
  secrets: "adminHostingSecrets",
  databaseReads: "adminHostingDatabaseReads",
  databaseWrites: "adminHostingDatabaseWrites",
  databaseDeletes: "adminHostingDatabaseDeletes",
  databaseStorage: "adminHostingDatabaseStorage",
  databaseBackups: "adminHostingDatabaseBackups",
  transfer: "adminHostingTransfer",
  siteStorage: "adminHostingSiteStorage",
  uploadedFiles: "adminHostingUploadedFiles",
  fileDownloads: "adminHostingFileDownloads",
  typicalResponse: "adminHostingTypicalResponse",
  slowResponse: "adminHostingSlowResponse",
  startup: "adminHostingStartup",
  peakMemory: "adminHostingPeakMemory",
  peakCpu: "adminHostingPeakCpu",
  failedRequests: "adminHostingFailedRequests",
  rejectedRequests: "adminHostingRejectedRequests",
  lastBackup: "adminHostingLastBackup",
  serverUpdate: "adminHostingServerUpdate",
};

// From this share of a free quota on, the row turns red.
const HIGH_USE = 0.8;

const PER_LABEL_KEYS = { month: "adminHostingPerMonth", day: "adminHostingPerDay" } as const;

type Translate = (key: TranslationKey) => string;

function itemLabel(id: string, t: Translate) {
  return ITEM_LABEL_KEYS[id] ? t(ITEM_LABEL_KEYS[id]) : id;
}

// 1.12 GB, 279 MB, 0.06 MB, 10 min, 50 hours, 0.03 seconds, 30% or a plain count.
function formatAmount(value: number, unit: HostingUnit, t: Translate, locale: string) {
  const number = (amount: number, maximumFractionDigits = 0) => amount.toLocaleString(locale, { maximumFractionDigits });
  switch (unit) {
    case "bytes": {
      const megabytes = value / 2 ** 20;
      if (megabytes >= 1024) return `${number(megabytes / 1024, 1)} ${t("adminHostingGigabytes")}`;
      return `${number(megabytes, megabytes >= 10 ? 0 : megabytes >= 1 ? 1 : 2)} ${t("adminHostingMegabytes")}`;
    }
    case "seconds":
      return value >= 3600
        ? `${number(value / 3600, 1)} ${t("adminHostingHours")}`
        : `${number(value / 60, value < 600 ? 1 : 0)} ${t("adminHostingMinutes")}`;
    case "gibSeconds":
      return `${number(value)} ${t("adminHostingGigabyteSeconds")}`;
    case "milliseconds":
      return `${number(value / 1000, value < 100 ? 2 : 1)} ${t("adminHostingSeconds")}`;
    case "share":
      return value.toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
    default:
      return number(value);
  }
}

function MonthCost({ label, cost, currency, locale }: { label: string; cost: HostingMonthCost; currency: string; locale: string }) {
  const [year, month] = cost.month.split("-").map(Number);
  const monthName = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(locale, {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  });
  return (
    <div className="visits-tile visits-tile-lead hosting-cost">
      <dt className="visits-tile-label">
        {label}
        <span className="hosting-cost-month">{monthName}</span>
      </dt>
      <dd className="visits-tile-value">{cost.amount.toLocaleString(locale, { style: "currency", currency })}</dd>
    </div>
  );
}

function formatDate(date: string, locale: string) {
  return new Date(date).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
}

// How much of its free quota a row takes, as a bar and in words. A quota that
// renews daily is compared with the busiest day, not with the whole 30 days.
function QuotaUse({ item, locale }: { item: HostingUsageItem; locale: string }) {
  const { t } = useLanguage();
  if (item.used === null || !item.free) return null;
  const share = (item.busiestDay ?? item.used) / item.free;
  const percent = (value: number) => value.toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
  return (
    <span className={`hosting-use${share >= HIGH_USE ? " is-high" : ""}`}>
      <span className="hosting-use-bar" aria-hidden="true">
        {share > 0 && <span style={{ width: `${Math.min(share, 1) * 100}%` }} />}
      </span>
      {share > 0 && share < 0.01 ? `${t("adminHostingLessThan")}${percent(0.01)}` : percent(share)} {t("adminHostingOfQuota")}
    </span>
  );
}

function UsageTable({ title, items, locale }: { title: string; items: HostingUsageItem[]; locale: string }) {
  const { t } = useLanguage();
  return (
    <section className="hosting-card">
      <h2 className="visits-card-title">{title}</h2>
      <table className="visits-table hosting-table">
        <thead>
          <tr>
            <th scope="col">{t("adminHostingItem")}</th>
            <th scope="col">{t("adminHostingUsed")}</th>
            <th scope="col">{t("adminHostingFree")}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <th scope="row">{itemLabel(item.id, t)}</th>
              <td>
                {item.used === null ? t("adminHostingNotAvailable") : formatAmount(item.used, item.unit, t, locale)}
                {item.busiestDay !== undefined && (
                  <span className="hosting-busiest-day">
                    {t("adminHostingBusiestDay")} {formatAmount(item.busiestDay, item.unit, t, locale)}
                  </span>
                )}
                <QuotaUse item={item} locale={locale} />
              </td>
              <td>
                {item.free === null ? t("adminHostingNoFree") : formatAmount(item.free, item.unit, t, locale)}
                {item.per && ` ${t(PER_LABEL_KEYS[item.per])}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

// The admin area's server and storage tab. It is put on the page each time the
// tab opens, so every visit to it loads the numbers again; leaving cancels a
// load still on its way.
export default function HostingUsagePanel() {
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
    // One tick late, so React's development-only double mount sends one
    // request and not two (as in AdminDashboard).
    const handle = setTimeout(() => {
      fetchHostingUsage(token, controller.signal)
        .then(setUsage)
        .catch((error) => {
          if (controller.signal.aborted) return;
          if (error instanceof UnauthorizedError) {
            clearAdminToken();
            router.replace("/login");
          } else setErrorKey(error instanceof LiveOnlyError ? "adminHostingLiveOnly" : "adminHostingError");
        });
    }, 0);
    return () => {
      clearTimeout(handle);
      controller.abort();
    };
  }, [router]);

  if (errorKey) return <p className="admin-status">{t(errorKey)}</p>;
  if (!usage) {
    return (
      <div className="admin-status">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      <p className="visits-since">
        {t("adminHostingUpdatedAt")}{" "}
        {formatDate(usage.updatedAt, locale)}
      </p>

      <h2 className="visits-card-title hosting-costs-title">{t("adminHostingCostTitle")}</h2>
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

      <section className="hosting-card">
        <h2 className="visits-card-title">{t("adminHostingHealth")}</h2>
        <table className="visits-table hosting-table hosting-performance">
          <tbody>
            {usage.health.map(({ id, at, late }) => (
              <tr key={id}>
                <th scope="row">{itemLabel(id, t)}</th>
                <td className={late ? "hosting-late" : undefined}>
                  {at ? formatDate(at, locale) : t(late ? "adminHostingNoBackup" : "adminHostingNotAvailable")}
                  {at && late && <span className="hosting-busiest-day">{t("adminHostingBackupLate")}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {usage.groups.map(({ id, items }) => (
        <UsageTable key={id} title={GROUP_LABEL_KEYS[id] ? t(GROUP_LABEL_KEYS[id]) : id} items={items} locale={locale} />
      ))}

      <section className="hosting-card">
        <h2 className="visits-card-title">{t("adminHostingPerformance")}</h2>
        <table className="visits-table hosting-table hosting-performance">
          <thead>
            <tr>
              <th scope="col">{t("adminHostingItem")}</th>
              <th scope="col">{t("adminHostingLast30")}</th>
            </tr>
          </thead>
          <tbody>
            {usage.performance.map(({ id, unit, value }) => (
              <tr key={id}>
                <th scope="row">{itemLabel(id, t)}</th>
                <td>{value === null ? t("adminHostingNotAvailable") : formatAmount(value, unit, t, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
