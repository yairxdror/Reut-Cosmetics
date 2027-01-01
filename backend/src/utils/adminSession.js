import crypto from "node:crypto";
import jwt from "jsonwebtoken";

// The admin's login: a signed token that lasts 90 days and is replaced with a
// fresh one whenever the admin comes back to the site (POST
// /api/auth/session), so it runs out only after 90 days without a visit.
const LIFETIME_SECONDS = 90 * 24 * 60 * 60;
export const ADMIN_SESSION_MS = LIFETIME_SECONDS * 1000;

// Identifies the current email and password without revealing them. Every
// token carries it, so changing either one logs out every device at once: the
// only way to do that, since the tokens themselves aren't stored anywhere.
function credentialsMark() {
  return crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(`admin-credentials\n${process.env.ADMIN_EMAIL}\n${process.env.ADMIN_PASSWORD_HASH}`)
    .digest("base64url")
    .slice(0, 22);
}

export function createAdminToken() {
  return jwt.sign({ role: "admin", email: process.env.ADMIN_EMAIL, mark: credentialsMark() }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: LIFETIME_SECONDS,
  });
}

// What a valid admin token holds, or null for anything else.
export function readAdminToken(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    return payload.role === "admin" && payload.mark === credentialsMark() ? payload : null;
  } catch {
    return null;
  }
}

export function bearerToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}
