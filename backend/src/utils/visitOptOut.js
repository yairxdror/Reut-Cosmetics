// Leaving a browser out of the visit counter for good: the owners' own
// phones and computers (the private /no-count page) and any browser the admin
// logs in from.
//
// It is remembered by a cookie the server sets. Browsers keep that far longer
// than anything a page stores itself (an iPhone erases page storage after
// about a week without a visit), and every visit from the browser renews it,
// so it lasts as long as the browser comes back at least once in 400 days,
// the longest browsers keep a cookie. Firebase Hosting passes only a cookie
// named __session on to the server, hence the name. It holds nothing but this
// marker, the same for everyone.

const COOKIE_NAME = "__session";
const COOKIE_VALUE = "no-count";
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
};
const MAX_AGE_MS = 400 * 24 * 60 * 60 * 1000;

export function hasVisitOptOut(req) {
  const header = req.headers.cookie;
  if (typeof header !== "string") return false;
  return header.split(";").some((part) => {
    const separator = part.indexOf("=");
    return separator !== -1 && part.slice(0, separator).trim() === COOKIE_NAME && part.slice(separator + 1).trim() === COOKIE_VALUE;
  });
}

// Sets (or renews) the cookie on this response.
export function rememberVisitOptOut(res) {
  res.cookie(COOKIE_NAME, COOKIE_VALUE, { ...COOKIE_OPTIONS, maxAge: MAX_AGE_MS });
}

export function forgetVisitOptOut(res) {
  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
}
