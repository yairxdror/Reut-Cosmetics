import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { limitEveryone, limitPerVisitor } from "../utils/clientAddress.js";
import { rememberVisitOptOut } from "../utils/visitOptOut.js";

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

  const token = jwt.sign({ role: "admin", email: adminEmail }, jwtSecret, { algorithm: "HS256", expiresIn: "8h" });

  // The admin's own browsing is never counted as visits, from now on and
  // after logging out too.
  rememberVisitOptOut(res);
  res.json({ token });
}));

export default router;
