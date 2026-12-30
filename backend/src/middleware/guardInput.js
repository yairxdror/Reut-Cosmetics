import { cleanText } from "../utils/cleanText.js";

// Runs before every /api route, so every field of every form, including ones
// added later, arrives already checked. Each route still checks its own
// fields' type, length and meaning. Markup such as "<script>" is kept as
// typed: the site shows text as text, never as HTML, so it can't run, and
// cutting it would spoil innocent text like "<3".

// Far beyond what any form on the site sends.
const MAX_DEPTH = 5;
const MAX_VALUES = 200;

// Names that reach into every object in the program instead of adding a field.
const FORBIDDEN_NAMES = new Set(["__proto__", "constructor", "prototype"]);

// Must reach the login exactly as typed, or a correct password could fail.
const UNTOUCHED_FIELDS = new Set(["password"]);

class InvalidInputError extends Error {}

function cleanValue(value, budget, depth = 0) {
  if (--budget.left < 0 || depth > MAX_DEPTH) throw new InvalidInputError();
  if (typeof value === "string") return cleanText(value);
  if (Array.isArray(value)) return value.map((item) => cleanValue(item, budget, depth + 1));
  if (value === null || typeof value !== "object") return value;

  const cleaned = {};
  for (const [name, item] of Object.entries(value)) {
    if (FORBIDDEN_NAMES.has(name)) throw new InvalidInputError();
    cleaned[name] = UNTOUCHED_FIELDS.has(name) && typeof item === "string" ? item : cleanValue(item, budget, depth + 1);
  }
  return cleaned;
}

export function guardInput(req, res, next) {
  // Another website making its visitors' browsers send something here. The
  // browser itself writes this header, so a page can't fake it; anything that
  // isn't a browser doesn't send it and is held by the rate limits.
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && req.headers["sec-fetch-site"] === "cross-site") {
    return res.status(403).json({ error: "Cross-site requests are not allowed" });
  }

  try {
    if (req.body !== undefined) req.body = cleanValue(req.body, { left: MAX_VALUES });
    req.query = cleanValue(req.query, { left: MAX_VALUES });
  } catch (error) {
    if (!(error instanceof InvalidInputError)) return next(error);
    return res.status(400).json({ error: "Invalid input" });
  }
  next();
}
