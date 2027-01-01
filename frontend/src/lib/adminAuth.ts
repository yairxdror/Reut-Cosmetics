import { API_BASE_URL } from "@/lib/api";
import { excludeThisBrowserFromVisitCount } from "@/lib/visits";

const ADMIN_TOKEN_KEY = "adminToken";
const ADMIN_AUTH_EVENT = "admin-auth-changed";

// The login lasts 90 days from the admin's last visit: each visit swaps the
// token for a fresh one (refreshAdminSession). The server keeps the login in a
// cookie too, which this page can't read and an iPhone doesn't erase after a
// week without a visit the way it erases the token kept here. A second cookie,
// which the page can read, only says that there is such a login.
// See backend/src/utils/browserCookie.js.
const SESSION_HINT_COOKIE = "adminSession";
const REFRESH_AFTER_MS = 60 * 60 * 1000;

function decodeJwtPayload(token: string): { exp?: number; iat?: number } | null {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function isAdminLoggedIn(): boolean {
  const token = getAdminToken();
  if (!token) return false;
  const payload = decodeJwtPayload(token);
  return typeof payload?.exp === "number" && payload.exp * 1000 > Date.now();
}

export function setAdminToken(token: string) {
  window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
  // From now on this browser's page views aren't counted as visitors.
  excludeThisBrowserFromVisitCount();
  window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
}

function hasSessionHint(): boolean {
  return document.cookie.split("; ").includes(`${SESSION_HINT_COOKIE}=1`);
}

let refresh: { done: Promise<void>; controller: AbortController } | null = null;

// Renews the login for another 90 days, or brings it back when the browser
// has erased the token. Does nothing for ordinary visitors, or within an hour
// of the last time. Without a connection everything stays as it was. Never
// rejects.
export function refreshAdminSession(): Promise<void> {
  if (refresh) return refresh.done;
  const token = getAdminToken();
  if (!token && !hasSessionHint()) return Promise.resolve();
  const issuedAt = (token && decodeJwtPayload(token)?.iat) || 0;
  if (isAdminLoggedIn() && Date.now() - issuedAt * 1000 < REFRESH_AFTER_MS) return Promise.resolve();

  const controller = new AbortController();
  const done = requestSession(token, controller.signal).finally(() => {
    if (refresh?.controller === controller) refresh = null;
  });
  refresh = { done, controller };
  return done;
}

async function requestSession(token: string | null, signal: AbortSignal) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/session`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
      signal,
    });
    const body = res.ok ? await res.json() : null;
    if (signal.aborted) return;
    if (getAdminToken() !== token) {
      // Logged in again in another tab meanwhile, or logged out there: then
      // this answer has just brought the cookies back, so drop them again.
      if (body && !getAdminToken()) logoutAdmin();
      return;
    }
    if (body) setAdminToken(body.token);
    else if (res.status === 401) clearAdminToken();
  } catch {
    // no connection: tried again on the next visit
  }
}

export function logoutAdmin() {
  clearAdminToken();
  // Even if this never arrives the login won't come back: without the hint
  // cookie, just deleted, the page doesn't ask for it.
  fetch(`${API_BASE_URL}/api/auth/logout`, { method: "POST", credentials: "include", keepalive: true }).catch(() => {});
}

// Forgets the login on this device.
export function clearAdminToken() {
  refresh?.controller.abort();
  refresh = null;
  document.cookie = `${SESSION_HINT_COOKIE}=; path=/; max-age=0; secure; samesite=lax`;
  window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
}

export { ADMIN_AUTH_EVENT };
