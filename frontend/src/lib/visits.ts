import { API_BASE_URL, UnauthorizedError } from "@/lib/api";

// Anonymous visit counting (see backend/src/routes/visits.js): each page
// view is reported with nothing but its path. No cookie and nothing about the
// visitor is kept on the device. The one exception is the owners' own
// browsers, which keep a marker so they are left out of the count.

// Set on a browser the admin has logged in from (see setAdminToken), and
// kept after logging out or the login expiring. It only saves those page
// views the request: the lasting marker is the cookie the server sets at
// login and on the /no-count page (backend/src/utils/browserCookie.js), which
// an iPhone doesn't erase after a week without a visit the way it erases
// this.
const OPT_OUT_KEY = "excludeFromVisitCount";

export function excludeThisBrowserFromVisitCount() {
  try {
    window.localStorage.setItem(OPT_OUT_KEY, "1");
  } catch {
    // storage unavailable (private mode quota, blocked): nothing to remember
  }
}

// Undoes excludeThisBrowserFromVisitCount (the /no-count page's "count this
// device again").
export function includeThisBrowserInVisitCount() {
  try {
    window.localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    // storage unavailable: nothing was remembered either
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
// Sends the opt-out cookie when there is one: the server then counts nothing
// and renews it.
export function recordVisit(path: string) {
  fetch(`${API_BASE_URL}/api/visits`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
    keepalive: true,
    credentials: "include",
  }).catch(() => {});
}

// The private /no-count page: leaves this browser out of the count for good
// (true) or counts it again (false). The server remembers it in a cookie that
// every visit renews, see backend/src/utils/browserCookie.js. Resolves to the
// state the server confirmed.
export async function setVisitCountOptOut(optedOut: boolean): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/api/visits/opt-out`, {
    method: optedOut ? "POST" : "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`Failed to update the visit count opt-out: ${res.status}`);
  }
  const body = await res.json();
  return body.optedOut === true;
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
