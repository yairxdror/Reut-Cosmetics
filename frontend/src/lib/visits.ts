import { API_BASE_URL, UnauthorizedError } from "@/lib/api";

// Anonymous visit counting (see backend/src/routes/visits.js): each page
// view is reported with nothing but its path. No cookie and nothing about the
// visitor is kept on the device.

// Set on a browser the admin has logged in from (see setAdminToken), and
// kept after logging out or the login expiring, so the business owner's own
// browsing never counts as visitors.
const OPT_OUT_KEY = "excludeFromVisitCount";

export function excludeThisBrowserFromVisitCount() {
  try {
    window.localStorage.setItem(OPT_OUT_KEY, "1");
  } catch {
    // storage unavailable (private mode quota, blocked): nothing to remember
  }
}

// Whether this browser's page views are left uncounted: one the admin has
// logged in from, or one driven by automation (search engine renderers,
// test tools), which announce themselves this way. A login from before this
// flag existed is checked separately, see VisitTracker.
export function isBrowserExcludedFromVisitCount(): boolean {
  if (navigator.webdriver) return true;
  try {
    return window.localStorage.getItem(OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

// Fire-and-forget: keepalive lets it finish even if the visitor leaves the
// page right away, and a failure is of no interest to the visitor.
export function recordVisit(path: string) {
  fetch(`${API_BASE_URL}/api/visits`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
    keepalive: true,
  }).catch(() => {});
}

export interface VisitDay {
  date: string;
  views: number;
  visitors: number;
  pages: Record<string, number>;
}

export interface VisitStats {
  today: string;
  days: VisitDay[];
}

// Every day from the first one counted up to today, oldest first.
export async function fetchVisitStats(token: string, signal?: AbortSignal): Promise<VisitStats> {
  const res = await fetch(`${API_BASE_URL}/api/visits/stats`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (!res.ok) {
    throw new Error(`Failed to load visit stats: ${res.status}`);
  }
  return res.json();
}
