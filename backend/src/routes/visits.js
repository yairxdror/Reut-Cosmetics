import { Router } from "express";
import crypto from "node:crypto";
import { listVisitDays, purgeVisitorCodes, recordVisit } from "../repositories/visitsRepository.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { clientAddress, limitPerVisitor } from "../utils/clientAddress.js";
import { forgetVisitOptOut, hasVisitOptOut, rememberVisitOptOut } from "../utils/browserCookie.js";

const router = Router();

// Anonymous visit counting, without cookies or anything stored on the
// visitor's device. Each counted page view adds to that day's totals; to
// count each visitor once a day, the server derives a one-way code from the
// day, the request's IP address and browser name. The code can't be turned
// back into either, changes every day (so visits can't be linked across
// days), and is deleted once the day is over — only the totals are kept.

// The pages counted, by path, and the key each one's views are stored under.
// Anything else (the admin pages, a mistyped address) isn't counted, so a
// request can never add arbitrary keys to the stored totals. A Map, not a
// plain object, so a path like "__proto__" or "constructor" can't match an
// inherited property.
const PAGE_KEYS = new Map([
  ["/", "home"],
  ["/faq", "faq"],
  ["/health-declaration", "healthDeclaration"],
  ["/care-instructions", "careInstructions"],
  ["/courses", "courses"],
  ["/permanent-makeup", "permanentMakeup"],
  ["/eyebrow-design", "eyebrowDesign"],
  ["/bridal-makeup", "bridalMakeup"],
  ["/facial-waxing", "facialWaxing"],
  ["/works", "works"],
  ["/privacy-policy", "privacyPolicy"],
  ["/terms", "terms"],
  ["/accessibility", "accessibility"],
]);

// Search engines, link previews, monitoring and scripts. Browsers driven by
// test tools are left out on the page itself. App names alone (WhatsApp,
// Telegram, Instagram...) are not listed: their link previews never run the
// page's script and the ones that could are named "...bot", while their
// built-in browsers, which do carry the app's name, are real visitors.
const BOT_USER_AGENT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|undici|go-http|java\/|okhttp|httpclient/i;

const ISRAEL_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jerusalem",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Today's date in Israel, as "YYYY-MM-DD".
export function israelDate(now = new Date()) {
  return ISRAEL_DATE.format(now);
}

// The calendar date `days` before the given "YYYY-MM-DD" one (after it, for
// a negative `days`).
function shiftDate(date, days) {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() - days);
  return shifted.toISOString().slice(0, 10);
}

// Keyed from the server's secret (never stored with the codes), so nobody
// holding the stored codes alone can test an IP address against them.
const codeKey = crypto
  .createHmac("sha256", process.env.VISITS_SECRET || process.env.JWT_SECRET || crypto.randomBytes(32))
  .update("visit-codes")
  .digest();

function visitorCode(date, req) {
  return crypto
    .createHmac("sha256", codeKey)
    .update(`${date}\n${clientAddress(req)}\n${req.headers["user-agent"] || ""}`)
    .digest("hex")
    .slice(0, 32);
}

// Generous for real browsing (every page a visitor opens is one request),
// tight enough that one address can't run the counts up.
const recordVisitLimiter = limitPerVisitor({
  windowMs: 60 * 60 * 1000,
  limit: 200,
  message: { error: "Too many requests" },
});

// Always answers 204 with no body, counted or not: nothing to read back.
router.post("/", recordVisitLimiter, asyncHandler(async (req, res) => {
  // A browser left out of the count (see browserCookie.js): renewed with each
  // visit, so it never runs out while the browser keeps coming back.
  if (hasVisitOptOut(req)) {
    rememberVisitOptOut(req, res);
    return res.status(204).end();
  }
  const userAgent = req.headers["user-agent"] || "";
  const pageKey = typeof req.body?.path === "string" ? PAGE_KEYS.get(req.body.path) : undefined;
  if (pageKey && userAgent && !BOT_USER_AGENT.test(userAgent)) {
    const date = israelDate();
    await recordVisit({ date, pageKey, visitorCode: visitorCode(date, req) });
  }
  res.status(204).end();
}));

// The private /no-count page: leave this browser out of the count, count it
// again, or tell which it is. Nothing is stored on the server; never cached.
function answerOptOut(res, optedOut) {
  res.set("Cache-Control", "no-store").json({ optedOut });
}
router.get("/opt-out", (req, res) => answerOptOut(res, hasVisitOptOut(req)));
router.post("/opt-out", (req, res) => {
  rememberVisitOptOut(req, res);
  answerOptOut(res, true);
});
router.delete("/opt-out", (req, res) => {
  forgetVisitOptOut(res);
  answerOptOut(res, false);
});

// Daily totals for the admin dashboard: every day from the first one counted
// up to today (Israel time), oldest first, with zero-filled days (just today
// before anything is counted). The dashboard shows the last 30 or all of them.
// One small stored document per day, so even years of them stay light.
router.get("/stats", requireAdmin, asyncHandler(async (req, res) => {
  const today = israelDate();
  const recordedDays = await listVisitDays(today);
  const recorded = new Map(recordedDays.map((day) => [day.date, day]));

  const series = [];
  for (let date = recordedDays[0]?.date ?? today; date <= today; date = shiftDate(date, -1)) {
    const day = recorded.get(date);
    series.push({ date, views: day?.views ?? 0, visitors: day?.visitors ?? 0, pages: day?.pages ?? {} });
  }
  res.json({ today, days: series });
}));

// Called at startup and once a day: deletes the visitor codes of every day
// before yesterday. Yesterday's are kept until then so a visit written just
// before midnight is never caught by a purge running at the same moment.
export async function purgeOldVisitorCodes() {
  return purgeVisitorCodes(shiftDate(israelDate(), 1));
}

export default router;
