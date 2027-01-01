import { ADMIN_SESSION_MS, readAdminToken } from "./adminSession.js";

// What the site remembers about the owners' own browsers, in cookies the
// server sets. Browsers keep those far longer than anything a page stores
// itself: an iPhone erases page storage after about a week without a visit.
//
// Firebase Hosting passes only a cookie named __session on to the server, so
// that one cookie holds both things:
//   "no-count"          leave this browser out of the visit counter: one the
//                       admin has logged in from, or that opened the private
//                       /no-count page. The same for everyone.
//   "no-count.<token>"  the same, and the admin is logged in here.
//
// The visit counter's part lasts as long as the browser comes back at least
// once in 400 days, the longest browsers keep a cookie. The login's 90 days
// are set by the token itself.
const COOKIE_NAME = "__session";
const OPT_OUT = "no-count";
const MAX_AGE_MS = 400 * 24 * 60 * 60 * 1000;
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
};

// Tells the page that there is a login to ask the server for, so that
// ordinary visitors' browsers never have to ask. Readable by the page
// (frontend/src/lib/adminAuth.ts) and worth nothing on its own.
const HINT_NAME = "adminSession";
const HINT_OPTIONS = { ...COOKIE_OPTIONS, httpOnly: false };

function cookieValue(req) {
  for (const part of (req.headers.cookie || "").split(";")) {
    const separator = part.indexOf("=");
    if (separator !== -1 && part.slice(0, separator).trim() === COOKIE_NAME) return part.slice(separator + 1).trim();
  }
  return "";
}

export function hasVisitOptOut(req) {
  const value = cookieValue(req);
  return value === OPT_OUT || value.startsWith(`${OPT_OUT}.`);
}

// The login token kept in the cookie, if any. Not checked here.
export function cookieAdminToken(req) {
  const value = cookieValue(req);
  return value.startsWith(`${OPT_OUT}.`) ? value.slice(OPT_OUT.length + 1) : null;
}

// Sets (or renews) the opt-out. A login still good is left as it is: that
// cookie already opts out, and is renewed along with the login.
export function rememberVisitOptOut(req, res) {
  if (readAdminToken(cookieAdminToken(req))) return;
  res.cookie(COOKIE_NAME, OPT_OUT, { ...COOKIE_OPTIONS, maxAge: MAX_AGE_MS });
}

export function forgetVisitOptOut(res) {
  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
}

export function rememberAdminLogin(res, token) {
  res.cookie(COOKIE_NAME, `${OPT_OUT}.${token}`, { ...COOKIE_OPTIONS, maxAge: MAX_AGE_MS });
  res.cookie(HINT_NAME, "1", { ...HINT_OPTIONS, maxAge: ADMIN_SESSION_MS });
}

// The browser stays out of the visit counter after logging out too.
export function forgetAdminLogin(req, res) {
  if (cookieAdminToken(req)) res.cookie(COOKIE_NAME, OPT_OUT, { ...COOKIE_OPTIONS, maxAge: MAX_AGE_MS });
  res.clearCookie(HINT_NAME, HINT_OPTIONS);
}
