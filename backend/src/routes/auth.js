import { Router } from "express";
import bcrypt from "bcryptjs";
import { asyncHandler } from "../utils/asyncHandler.js";
import { limitEveryone, limitPerVisitor } from "../utils/clientAddress.js";
import { bearerToken, createAdminToken, readAdminToken } from "../utils/adminSession.js";
import { cookieAdminToken, forgetAdminLogin, rememberAdminLogin } from "../utils/browserCookie.js";

const router = Router();

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_CREDENTIAL_LENGTH = 200;

const loginLimiter = limitPerVisitor({
  windowMs: LOGIN_WINDOW_MS,
  limit: 10,
  message: { error: "Too many login attempts. Please try again later." },
});

// Wrong guesses from everyone together. While it is reached nobody can log
// in, the admin included, but someone already logged in isn't affected.
const allFailedLoginsLimiter = limitEveryone({
  windowMs: LOGIN_WINDOW_MS,
  limit: 100,
  skipSuccessfulRequests: true,
  message: { error: "Too many login attempts. Please try again later." },
});

router.post("/login", loginLimiter, allFailedLoginsLimiter, asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  // The JSON body can carry any type here, not just text.
  const isCredential = (value) => typeof value === "string" && value !== "" && value.length <= MAX_CREDENTIAL_LENGTH;
  if (!isCredential(email) || !isCredential(password)) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
  const jwtSecret = process.env.JWT_SECRET;

  if (!adminEmail || !adminPasswordHash || !jwtSecret) {
    console.error("Admin login is not configured: missing ADMIN_EMAIL, ADMIN_PASSWORD_HASH or JWT_SECRET");
    return res.status(500).json({ error: "Login is not configured" });
  }

  const emailMatches = email.trim().toLowerCase() === adminEmail.trim().toLowerCase();
  const passwordMatches = await bcrypt.compare(password, adminPasswordHash);

  if (!emailMatches || !passwordMatches) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  sendNewToken(res);
}));

// Starts the 90 days over. The cookie that keeps the login also leaves the
// admin's own browsing out of the visit counter, after logging out too.
function sendNewToken(res) {
  const token = createAdminToken();
  rememberAdminLogin(res, token);
  res.set("Cache-Control", "no-store").json({ token });
}

// The site calls this when a logged-in admin comes back: swaps a login that is
// still good for a fresh one. The page sends the token it kept or, when the
// browser has erased it, nothing, and then the cookie's is used.
router.post("/session", (req, res) => {
  if (readAdminToken(bearerToken(req)) || readAdminToken(cookieAdminToken(req))) {
    return sendNewToken(res);
  }
  forgetAdminLogin(req, res);
  res.status(401).json({ error: "Not logged in" });
});

router.post("/logout", (req, res) => {
  forgetAdminLogin(req, res);
  res.status(204).end();
});

export default router;
