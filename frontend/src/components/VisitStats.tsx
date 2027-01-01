"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { TranslationKey } from "@/translations/he";
import { getAdminToken } from "@/lib/adminAuth";
import { fetchVisitStats, type VisitDay } from "@/lib/visits";
import Spinner from "@/components/Spinner";

// Every day since counting began is fetched once; the range buttons only
// choose how much of it to show.
const RANGES = [
  { id: "last30", days: 30, labelKey: "adminVisitsLast30" },
  { id: "all", days: Infinity, labelKey: "adminVisitsAllTime" },
] as const satisfies readonly { id: string; days: number; labelKey: TranslationKey }[];
type RangeId = (typeof RANGES)[number]["id"];

// A long range is drawn per week, then per month, so the chart never gets
// more columns than fit on a phone.
const MAX_DAY_COLUMNS = 31;
const MAX_WEEK_COLUMNS = 26;

type Grouping = "day" | "week" | "month";

const GROUPING_KEYS: Record<Grouping, { chartTitle: TranslationKey; column: TranslationKey }> = {
  day: { chartTitle: "adminVisitsChartTitle", column: "adminVisitsDate" },
  week: { chartTitle: "adminVisitsChartTitleWeek", column: "adminVisitsWeek" },
  month: { chartTitle: "adminVisitsChartTitleMonth", column: "adminVisitsMonth" },
};

// One chart column / table row: a day, a week or a month.
interface Period {
  key: string;
  shortLabel: string;
  longLabel: string;
  visitors: number;
  pages: Record<string, number>;
}

type Translate = (key: TranslationKey) => string;

// The backend's page keys (backend/src/routes/visits.js) and their names.
const PAGE_LABEL_KEYS: Record<string, TranslationKey> = {
  home: "adminVisitsPageHome",
  faq: "faq",
  healthDeclaration: "healthDeclaration",
  careInstructions: "careInstructions",
  courses: "privateCourses",
  permanentMakeup: "service1Title",
  eyebrowDesign: "ebPageTitle",
  bridalMakeup: "service2Title",
  facialWaxing: "service4Title",
  works: "worksTitle",
  privacyPolicy: "privacyPolicy",
  terms: "termsOfUse",
  accessibility: "accessibility",
};

type LoadState = "loading" | "loaded" | "error";

function pageName(page: string, t: Translate) {
  return PAGE_LABEL_KEYS[page] ? t(PAGE_LABEL_KEYS[page]) : page;
}

// The pages opened, most viewed first, with how many times each was opened.
function viewedPages(pages: Record<string, number>): [string, number][] {
  return Object.entries(pages)
    .filter(([, views]) => views > 0)
    .sort((a, b) => b[1] - a[1]);
}

// "דף הבית 30, שאלות ותשובות 12": for the table and the columns' spoken names.
function pagesText(pages: Record<string, number>, t: Translate, number: (value: number) => string) {
  return viewedPages(pages)
    .map(([page, views]) => `${pageName(page, t)} ${number(views)}`)
    .join(", ");
}

// "2026-12-09" as a date at UTC midnight, formatted in UTC too, so the day
// shown never shifts with the viewer's time zone.
function utcDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDate(date: string, locale: string, options: Intl.DateTimeFormatOptions) {
  return utcDate(date).toLocaleDateString(locale, { timeZone: "UTC", ...options });
}

// The Sunday on or before `date`: weeks start on Sunday in Israel.
function weekStart(date: string) {
  const day = utcDate(date);
  day.setUTCDate(day.getUTCDate() - day.getUTCDay());
  return day.toISOString().slice(0, 10);
}

function groupingFor(days: VisitDay[]): Grouping {
  if (days.length <= MAX_DAY_COLUMNS) return "day";
  return new Set(days.map((day) => weekStart(day.date))).size <= MAX_WEEK_COLUMNS ? "week" : "month";
}

// Adds up the days into periods. Visitors are summed too: someone who comes
// back on another day counts again.
function toPeriods(days: VisitDay[], grouping: Grouping, locale: string, weekOf: string): Period[] {
  const periods = new Map<string, Period>();
  for (const day of days) {
    const key = grouping === "day" ? day.date : grouping === "week" ? weekStart(day.date) : day.date.slice(0, 7);
    let period = periods.get(key);
    if (!period) {
      period = { key, ...periodLabels(key, grouping, locale, weekOf), visitors: 0, pages: {} };
      periods.set(key, period);
    }
    period.visitors += day.visitors;
    for (const [page, views] of Object.entries(day.pages)) period.pages[page] = (period.pages[page] ?? 0) + views;
  }
  return [...periods.values()];
}

// Short labels go under the chart; long ones in the tooltip, the column's
// spoken name and the table.
function periodLabels(key: string, grouping: Grouping, locale: string, weekOf: string) {
  if (grouping === "day") {
    return {
      shortLabel: formatDate(key, locale, { day: "numeric", month: "numeric" }),
      longLabel: formatDate(key, locale, { weekday: "short", day: "numeric", month: "numeric" }),
    };
  }
  if (grouping === "week") {
    return {
      shortLabel: formatDate(key, locale, { day: "numeric", month: "numeric" }),
      longLabel: `${weekOf} ${formatDate(key, locale, { day: "numeric", month: "numeric", year: "numeric" })}`,
    };
  }
  const firstDay = `${key}-01`;
  return {
    shortLabel: formatDate(firstDay, locale, { month: "short", year: "2-digit" }),
    longLabel: formatDate(firstDay, locale, { month: "long", year: "numeric" }),
  };
}

// Round gridline values: at most four steps of 1, 2 or 5 times a power of ten.
function axisTicks(max: number): number[] {
  const rawStep = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(rawStep, 1)));
  const step = [1, 2, 5, 10].map((factor) => factor * magnitude).find((value) => value >= rawStep) ?? 10 * magnitude;
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks: number[] = [];
  for (let value = 0; value <= top; value += step) ticks.push(value);
  return ticks;
}

// Which columns get a label under the axis: all of up to seven, else four.
function labelledIndexes(count: number): Set<number> {
  if (count <= 7) return new Set(Array.from({ length: count }, (_, index) => index));
  const last = count - 1;
  return new Set([0, Math.round(last / 3), Math.round((2 * last) / 3), last]);
}

// Where along the inline axis a column's centre sits, and which way a
// label anchored there should extend so it stays inside the chart.
function columnPosition(index: number, count: number) {
  const fraction = (index + 0.5) / count;
  const anchor = fraction < 0.15 ? "start" : fraction > 0.85 ? "end" : "center";
  return { insetInlineStart: `${fraction * 100}%`, anchor };
}

function VisitsChart({ periods, title, locale }: { periods: Period[]; title: string; locale: string }) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const number = (value: number) => value.toLocaleString(locale);
  const ticks = axisTicks(Math.max(...periods.map((period) => period.visitors)));
  const top = ticks[ticks.length - 1];
  const peakIndex = periods.reduce((peak, period, index) => (period.visitors > periods[peak].visitors ? index : peak), 0);
  const labelled = labelledIndexes(periods.length);
  const active = activeIndex === null ? null : periods[activeIndex];

  // The gridline values' gutter widens to fit the longest one (globals.css).
  const tickChars = Math.max(...ticks.map((value) => number(value).length));

  return (
    <figure className="visits-chart" style={{ "--visits-tick-chars": tickChars } as CSSProperties}>
      <figcaption className="visits-card-title">{title}</figcaption>
      <div className="visits-chart-plot">
        <div className="visits-chart-grid" aria-hidden="true">
          {ticks.map((value) => (
            <div className="visits-chart-gridline" key={value} style={{ bottom: `${(value / top) * 100}%` }}>
              <span className="visits-chart-tick">{number(value)}</span>
            </div>
          ))}
        </div>
        <div className="visits-chart-columns" onPointerLeave={() => setActiveIndex(null)}>
          {periods.map((period, index) => (
            <button
              type="button"
              className={`visits-chart-column${index === activeIndex ? " is-active" : ""}`}
              key={period.key}
              aria-label={[`${period.longLabel}: ${number(period.visitors)} ${t("adminVisitsVisitors")}`, pagesText(period.pages, t, number)].filter(Boolean).join(". ")}
              onPointerEnter={() => setActiveIndex(index)}
              onFocus={() => setActiveIndex(index)}
              onBlur={() => setActiveIndex(null)}
            >
              <span className="visits-chart-bar" style={{ height: `${(period.visitors / top) * 100}%` }} />
              {index === peakIndex && period.visitors > 0 && (
                <span className="visits-chart-peak" style={{ bottom: `${(period.visitors / top) * 100}%` }} aria-hidden="true">
                  {number(period.visitors)}
                </span>
              )}
            </button>
          ))}
        </div>
        {active && activeIndex !== null && (
          <div
            className={`visits-chart-tooltip is-${columnPosition(activeIndex, periods.length).anchor}`}
            style={{ insetInlineStart: columnPosition(activeIndex, periods.length).insetInlineStart }}
            aria-hidden="true"
          >
            <span className="visits-chart-tooltip-value">
              {number(active.visitors)} {t("adminVisitsVisitors")}
            </span>
            <span className="visits-chart-tooltip-detail">{active.longLabel}</span>
            {viewedPages(active.pages).length > 0 && (
              <ul className="visits-chart-tooltip-pages">
                {viewedPages(active.pages).map(([page, views]) => (
                  <li key={page}>
                    {pageName(page, t)} {number(views)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <div className="visits-chart-axis" aria-hidden="true">
        {periods.map((period, index) => {
          if (!labelled.has(index)) return null;
          const position = columnPosition(index, periods.length);
          return (
            <span
              className={`visits-chart-axis-label is-${position.anchor}`}
              key={period.key}
              style={{ insetInlineStart: position.insetInlineStart }}
            >
              {period.shortLabel}
            </span>
          );
        })}
      </div>
    </figure>
  );
}

export default function VisitStats() {
  const { t, language } = useLanguage();
  const locale = language === "he" ? "he-IL" : "en-US";
  const [days, setDays] = useState<VisitDay[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [rangeId, setRangeId] = useState<RangeId>("last30");
  const number = (value: number) => value.toLocaleString(locale);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) return;
    const controller = new AbortController();
    fetchVisitStats(token, controller.signal)
      .then((stats) => {
        setDays(stats.days);
        setLoadState("loaded");
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState("error");
      });
    return () => controller.abort();
  }, []);

  const range = RANGES.find((option) => option.id === rangeId) ?? RANGES[0];
  const shown = Number.isFinite(range.days) ? days.slice(-range.days) : days;
  const grouping = groupingFor(shown);
  const periods = toPeriods(shown, grouping, locale, t("adminVisitsWeekOf"));
  const totalVisitors = shown.reduce((sum, day) => sum + day.visitors, 0);
  const rangePages: Record<string, number> = {};
  for (const day of shown) {
    for (const [page, views] of Object.entries(day.pages)) rangePages[page] = (rangePages[page] ?? 0) + views;
  }
  const pages = viewedPages(rangePages);
  const totalViews = pages.reduce((sum, [, views]) => sum + views, 0);
  const maxPageViews = pages[0]?.[1] ?? 0;
  const hasVisits = pages.length > 0;

  return (
    <section className="visits-section" aria-busy={loadState === "loading"}>
      <div className="admin-section-head">
        {loadState === "loaded" && (
          <div className="visits-ranges" role="group" aria-label={t("adminVisitsRangeLabel")}>
            {RANGES.map((option) => (
              <button
                type="button"
                className="visits-range"
                key={option.id}
                aria-pressed={rangeId === option.id}
                onClick={() => setRangeId(option.id)}
              >
                {t(option.labelKey)}
              </button>
            ))}
          </div>
        )}
      </div>

      {loadState === "loading" && (
        <div className="admin-status">
          <Spinner />
        </div>
      )}

      {loadState === "error" && <p className="admin-status">{t("adminVisitsError")}</p>}

      {loadState === "loaded" && (
        <>
          {rangeId === "all" && hasVisits && (
            <p className="visits-since">
              {t("adminVisitsSince")} {formatDate(shown[0].date, locale, { day: "numeric", month: "long", year: "numeric" })}
            </p>
          )}

          <dl className="visits-tiles">
            {/* The range's own total leads; today's is the same in every range. */}
            <div className="visits-tile visits-tile-lead">
              <dt className="visits-tile-label">{t("adminVisitsVisitorsHeading")}</dt>
              <dd className="visits-tile-value">{number(totalVisitors)}</dd>
            </div>
            <div className="visits-tile">
              <dt className="visits-tile-label">{t("adminVisitsViewsHeading")}</dt>
              <dd className="visits-tile-value">{number(totalViews)}</dd>
            </div>
            <div className="visits-tile">
              <dt className="visits-tile-label">{t("adminVisitsTodayHeading")}</dt>
              <dd className="visits-tile-value">{number(days[days.length - 1]?.visitors ?? 0)}</dd>
            </div>
          </dl>

          {/* Nothing counted yet: the zeros in the tiles say it all. */}
          {hasVisits && (
            <>
              <div className="visits-cards">
                {periods.length > 1 && (
                  <VisitsChart periods={periods} title={t(GROUPING_KEYS[grouping].chartTitle)} locale={locale} />
                )}

                {/* Which pages were opened, and how many times each. */}
                <div className="visits-pages-card">
                  <h3 className="visits-card-title">{t("adminVisitsPagesHeading")}</h3>
                  <ol className="visits-pages">
                    {pages.map(([page, views]) => (
                      <li className="visits-page" key={page}>
                        <span className="visits-page-name">{pageName(page, t)}</span>
                        <span className="visits-page-track">
                          <span className="visits-page-bar" style={{ width: `calc((100% - 3.5rem) * ${views / maxPageViews})` }} />
                          <span className="visits-page-value">{number(views)}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {periods.length > 1 && (
                <details className="visits-table-toggle">
                  <summary>{t("adminVisitsTableView")}</summary>
                  <table className="visits-table">
                    <thead>
                      <tr>
                        <th scope="col">{t(GROUPING_KEYS[grouping].column)}</th>
                        <th scope="col">{t("adminVisitsVisitorsHeading")}</th>
                        <th scope="col">{t("adminVisitsPagesHeading")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...periods].reverse().map((period) => (
                        <tr key={period.key}>
                          <td>{period.longLabel}</td>
                          <td>{number(period.visitors)}</td>
                          <td>{pagesText(period.pages, t, number) || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
