"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAdmin } from "@/context/AdminContext";
import { useLanguage } from "@/context/LanguageContext";
import { clearAdminToken, isAdminLoggedIn, getAdminToken, refreshAdminSession } from "@/lib/adminAuth";
import { fetchHealthDeclarations, UnauthorizedError, type HealthDeclarationSubmission } from "@/lib/api";
import { QUESTIONS } from "@/components/HealthDeclarationForm";
import Spinner from "@/components/Spinner";
import Editable from "@/components/Editable";
import { BarChartIcon, ClipboardIcon, SearchIcon, ServerIcon } from "@/components/icons";
import HostingUsagePanel from "@/components/HostingUsage";
import VisitStats from "@/components/VisitStats";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

// A developer's own server keeps its own declarations, apart from the real
// ones, so an empty list there says where the customers' are.
const EMPTY_LIST_KEY =
  process.env.NODE_ENV === "production" ? "adminHealthDeclarationsEmpty" : "adminHealthDeclarationsLiveOnly";

const CONSENTS = [
  { field: "healthDeclarationConfirmed", textKey: "hdConfirmationText" },
  { field: "agreementAccepted", textKey: "hdAgreementCheckboxText" },
  { field: "privacyConsentAccepted", textKey: "hdPrivacyConsentText" },
] as const;

// The page's subjects. The open one is kept in the address
// (/admin?tab=declarations), so a refresh, a bookmark or the browser's Back
// button returns to it.
const TABS = [
  { id: "visits", labelKey: "adminVisitsTitle", icon: BarChartIcon },
  { id: "declarations", labelKey: "adminDeclarationsTab", icon: ClipboardIcon },
  { id: "hosting", labelKey: "adminHostingTitle", icon: ServerIcon },
] as const;
type TabId = (typeof TABS)[number]["id"];

type LoadState = "checking" | "loading" | "loadingMore" | "loaded" | "error";

// Only a stored literal true counts as checked, so a record with a false,
// missing or malformed flag can never be displayed as a confirmation.
function consentBadge(value: unknown) {
  if (value === true) return { className: "admin-consent-checked", labelKey: "adminConsentChecked" } as const;
  if (value === false) return { className: "admin-consent-unchecked", labelKey: "adminConsentNotChecked" } as const;
  return { className: "admin-consent-unchecked", labelKey: "adminConsentNotRecorded" } as const;
}

// Anything other than an explicit "yes"/"no" is unanswered — it must never
// fall through to "no", which would read as a real answer from the customer.
function answerBadge(answer: unknown, addedLater = false) {
  if (answer === "yes") return { className: "admin-answer-yes", labelKey: "adminAnswerYes" } as const;
  if (answer === "no") return { className: "admin-answer-no", labelKey: "adminAnswerNo" } as const;
  if (answer === undefined && addedLater) return { className: "", labelKey: "adminAnswerNotAsked" } as const;
  return { className: "admin-answer-missing", labelKey: "adminAnswerMissing" } as const;
}

// "050-123 4567" -> "0501234567", for a tap-to-call link.
function telHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : null;
}

function hasDeclarationIssue(submission: HealthDeclarationSubmission) {
  return (
    CONSENTS.some(({ field }) => submission[field] !== true) ||
    QUESTIONS.some(({ id, addedLater }) => answerBadge(submission.answers?.[id], addedLater).labelKey === "adminAnswerMissing")
  );
}

export default function AdminDashboard() {
  const { t, language } = useLanguage();
  const locale = language === "he" ? "he-IL" : "en-US";
  const router = useRouter();
  const { isAdmin } = useAdmin();
  const [submissions, setSubmissions] = useState<HealthDeclarationSubmission[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("checking");
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [committedSearch, setCommittedSearch] = useState("");
  const [hasMore, setHasMore] = useState(false);
  // How many declarations match (all of them when not searching).
  const [total, setTotal] = useState(0);
  const inFlightRef = useRef<AbortController | null>(null);
  // The open tab follows the address, however it changes (Back, a typed
  // address, the nav bar's admin button). A click also sets it directly:
  // useSearchParams catches up only a moment later, which would feel slow.
  const tabParam = useSearchParams().get("tab");
  const addressTab: TabId = TABS.find(({ id }) => id === tabParam)?.id ?? "visits";
  const [tab, setTab] = useState<TabId>(addressTab);
  const [seenAddressTab, setSeenAddressTab] = useState<TabId>(addressTab);
  if (addressTab !== seenAddressTab) {
    setSeenAddressTab(addressTab);
    setTab(addressTab);
  }
  const tabsStartRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  // Switching while scrolled down starts the other subject from its top, with
  // the tabs staying where they are, stuck under the nav bar.
  const shownTabRef = useRef(tab);
  useLayoutEffect(() => {
    if (shownTabRef.current === tab) return;
    shownTabRef.current = tab;
    const start = tabsStartRef.current;
    const tabs = tabsRef.current;
    if (!start || !tabs) return;
    const hiddenAbove = start.getBoundingClientRect().top - parseFloat(getComputedStyle(tabs).top);
    if (hiddenAbove < 0) start.closest(".page-scroll")?.scrollBy(0, hiddenAbove);
  }, [tab]);

  function openTab(id: TabId) {
    setTab(id);
    window.history.replaceState(null, "", id === "visits" ? window.location.pathname : `?tab=${id}`);
  }

  // Arrow keys move between the tabs (the usual keyboard pattern), in the
  // direction they point on the screen, and around from one end to the other.
  function handleTabKeyDown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const forward = (event.key === "ArrowLeft") === (language === "he");
    const index = TABS.findIndex(({ id }) => id === tab) + (forward ? 1 : -1);
    const next = TABS[(index + TABS.length) % TABS.length].id;
    openTab(next);
    document.getElementById(`admin-tab-${next}`)?.focus();
  }

  // Returns the stored admin token, or sends the user to the login page and
  // returns null when there isn't a valid one.
  const getTokenOrRedirect = useCallback(() => {
    const token = isAdminLoggedIn() ? getAdminToken() : null;
    if (!token) router.replace("/login");
    return token;
  }, [router]);

  // Fetches one page and applies the result. Starting a fetch cancels the one
  // before it, so a slow response to an older request (say, the search "a"
  // arriving after "ab") can never overwrite the newer results. Every state
  // update happens in the promise callbacks, so it's safe to start straight
  // from an effect. Returns the request's controller so a caller can cancel it.
  const fetchPage = useCallback(
    (token: string, search: string, offset: number, append: boolean) => {
      inFlightRef.current?.abort();
      const controller = new AbortController();
      inFlightRef.current = controller;
      fetchHealthDeclarations(token, { search, offset, limit: PAGE_SIZE }, controller.signal)
        .then((page) => {
          if (controller.signal.aborted) return;
          setSubmissions((prev) => (append ? [...prev, ...page.items] : page.items));
          setHasMore(page.hasMore);
          setTotal(page.total);
          setLoadState("loaded");
          setHasLoadedOnce(true);
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          if (err instanceof UnauthorizedError) {
            clearAdminToken();
            router.replace("/login");
          } else {
            setLoadState("error");
          }
        });
      return controller;
    },
    [router]
  );

  const loadPage = useCallback(
    (search: string, offset: number, append: boolean) => {
      const token = getTokenOrRedirect();
      if (!token) return;
      setLoadState(append ? "loadingMore" : "loading");
      fetchPage(token, search, offset, append);
    },
    [getTokenOrRedirect, fetchPage]
  );

  // The initial load doesn't set "loading": the starting "checking" state
  // already renders the same full-page spinner. It starts one tick late so
  // that React's development-only mount → unmount → mount check cancels the
  // first attempt before it's ever sent (not just after), leaving exactly one
  // request; the cleanup also cancels an in-flight load on a real unmount.
  // A login the browser has erased is first brought back from the server.
  useEffect(() => {
    let controller: AbortController | null = null;
    let cancelled = false;
    const handle = setTimeout(async () => {
      if (!isAdminLoggedIn()) await refreshAdminSession();
      if (cancelled) return;
      const token = getTokenOrRedirect();
      if (token) controller = fetchPage(token, "", 0, false);
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(handle);
      controller?.abort();
    };
  }, [getTokenOrRedirect, fetchPage]);

  // Only fetches once the trimmed input differs from the search already
  // loaded. That skips the first run (the initial load above covers it),
  // whitespace-only edits, and typing then deleting back within the debounce.
  useEffect(() => {
    const term = searchInput.trim();
    if (term === committedSearch) return;
    const handle = setTimeout(() => {
      setCommittedSearch(term);
      loadPage(term, 0, false);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [searchInput, committedSearch, loadPage]);

  function handleLoadMore() {
    loadPage(committedSearch, submissions.length, true);
  }

  // Logged out while the dashboard is open, here or in another tab: customers'
  // details must not stay on the screen.
  const loggedOut = hasLoadedOnce && !isAdmin;
  useEffect(() => {
    if (loggedOut) router.replace("/login");
  }, [loggedOut, router]);

  // Only replace the whole page with a bare status message before anything
  // has ever loaded. Once the search box has mounted once, it needs to stay
  // mounted across later searches — otherwise every debounced re-fetch
  // unmounts and remounts the <input>, dropping focus after every keystroke.
  if (loggedOut || (!hasLoadedOnce && (loadState === "checking" || loadState === "loading"))) {
    return (
      <div className="admin-status">
        <Spinner />
      </div>
    );
  }

  if (!hasLoadedOnce && loadState === "error") {
    return <p className="admin-status">{t("adminHealthDeclarationsError")}</p>;
  }

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <h1 className="admin-title">{t("adminDashboardTitle")}</h1>
          <p className="admin-today">
            {new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
      </header>

      <div ref={tabsStartRef} />
      <div
        className="admin-tabs"
        role="tablist"
        aria-label={t("adminDashboardTitle")}
        ref={tabsRef}
        style={{ "--tab-count": TABS.length, "--tab-index": TABS.findIndex(({ id }) => id === tab) } as CSSProperties}
        onKeyDown={handleTabKeyDown}
      >
        {TABS.map(({ id, labelKey, icon: TabIcon }) => (
          <button
            type="button"
            role="tab"
            className="admin-tab"
            key={id}
            id={`admin-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`admin-panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => openTab(id)}
          >
            <TabIcon size={20} className="admin-tab-icon" />
            <span>{t(labelKey)}</span>
            {id === "declarations" && total > 0 && <span className="admin-count">{total.toLocaleString(locale)}</span>}
          </button>
        ))}
      </div>

      {/* These two stay mounted, so the search, the range and what was already
          loaded are kept when switching. The server's tab doesn't: opening it
          loads its numbers anew. */}
      <div role="tabpanel" id="admin-panel-visits" aria-labelledby="admin-tab-visits" hidden={tab !== "visits"}>
        <VisitStats />
      </div>

      <div role="tabpanel" id="admin-panel-hosting" aria-labelledby="admin-tab-hosting" hidden={tab !== "hosting"}>
        {tab === "hosting" && <HostingUsagePanel />}
      </div>

      <div
        role="tabpanel"
        id="admin-panel-declarations"
        aria-labelledby="admin-tab-declarations"
        hidden={tab !== "declarations"}
      >
        <div className="admin-section-head">
          <div className="admin-search-wrap">
            <SearchIcon size={18} className="admin-search-icon" />
            <input
              type="text"
              className="form-input admin-search-input"
              placeholder={t("adminSearchPlaceholder")}
              aria-label={t("adminSearchPlaceholder")}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              maxLength={100}
            />
            {searchInput && (
              <button
                type="button"
                className="admin-search-clear"
                onClick={() => setSearchInput("")}
                aria-label={t("adminClearSearch")}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {loadState === "loading" && (
          <div className="admin-status">
            <Spinner />
          </div>
        )}

        {loadState === "error" && <p className="admin-status">{t("adminHealthDeclarationsError")}</p>}

        {loadState !== "loading" && loadState !== "error" && submissions.length === 0 && (
          <p className="admin-status admin-empty">
            {committedSearch ? t("adminNoSearchResults") : t(EMPTY_LIST_KEY)}
          </p>
        )}

        {loadState !== "loading" && loadState !== "error" && submissions.length > 0 && (
          <div className="admin-submission-list">
            {submissions.map((submission) => {
              const phoneLink = telHref(submission.phone);
              return (
                <details className="admin-submission" key={submission.id}>
                  <summary className="admin-submission-summary">
                    <span className="admin-submission-initial" aria-hidden="true">
                      {[...submission.fullName.trim()][0]}
                    </span>
                    <span className="admin-submission-name">
                      {submission.fullName}
                      {hasDeclarationIssue(submission) && (
                        <span className="admin-consent-alert">{t("adminDeclarationIssue")}</span>
                      )}
                    </span>
                    <span className="admin-submission-date">
                      {new Date(submission.submittedAt).toLocaleDateString(locale)}
                    </span>
                    {/* Opens and closes the declaration; turns over when open. */}
                    <svg className="admin-submission-chevron" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </summary>
                  <div className="admin-submission-body">
                    <dl className="admin-submission-info">
                      <div>
                        <dt>{t("hdIdNumberLabel")}</dt>
                        <dd>{submission.idNumber}</dd>
                      </div>
                      <div>
                        <dt>{t("hdPhoneLabel")}</dt>
                        <dd dir="ltr">{phoneLink ? <a href={phoneLink}>{submission.phone}</a> : submission.phone}</dd>
                      </div>
                    </dl>
                    <h3 className="admin-body-title">{t("hdQuestionnaireTitle")}</h3>
                    <ul className="admin-answer-list admin-questions-list">
                      {QUESTIONS.map((question) => {
                        const answer = submission.answers?.[question.id];
                        const detail = submission.details?.[question.id];
                        const badge = answerBadge(answer, question.addedLater);
                        return (
                          <li className="admin-answer-item" key={question.id}>
                            <span className="admin-answer-question">{t(question.textKey)}</span>
                            <span className={`admin-answer-value ${badge.className}`}>{t(badge.labelKey)}</span>
                            {answer === "yes" && detail && (
                              <span className="admin-answer-detail">
                                {t("adminDetailLabel")}: {detail}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                    <h3 className="admin-body-title admin-consents-title">{t("adminConsentsTitle")}</h3>
                    <ul className="admin-answer-list admin-consents-list">
                      {CONSENTS.map(({ field, textKey }) => {
                        const badge = consentBadge(submission[field]);
                        return (
                          <li className="admin-answer-item" key={field}>
                            <span className="admin-answer-question">{t(textKey)}</span>
                            <span className={`admin-answer-value ${badge.className}`}>{t(badge.labelKey)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </details>
              );
            })}
          </div>
        )}

        {hasMore && (loadState === "loaded" || loadState === "loadingMore") && (
          <div className="admin-load-more-row">
            <button type="button" className="btn btn-black" onClick={handleLoadMore} disabled={loadState === "loadingMore"}>
              {loadState === "loadingMore" ? t("adminLoadingMore") : <Editable contentKey="adminLoadMore">{t("adminLoadMore")}</Editable>}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
