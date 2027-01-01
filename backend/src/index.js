import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import healthDeclarationsRouter, { purgeExpiredHealthDeclarations } from "./routes/health-declarations.js";
import authRouter from "./routes/auth.js";
import reviewsRouter from "./routes/reviews.js";
import contentRouter from "./routes/content.js";
import faqRouter from "./routes/faq.js";
import worksRouter from "./routes/works.js";
import { guardInput } from "./middleware/guardInput.js";
import { securityHeaders } from "./middleware/securityHeaders.js";
import { limitPerVisitor } from "./utils/clientAddress.js";
import hostingUsageRouter from "./routes/hosting-usage.js";
import visitsRouter, { purgeOldVisitorCodes } from "./routes/visits.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;
const CLIENT_ORIGINS = (process.env.CLIENT_ORIGIN || "http://localhost:3001")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.disable("x-powered-by");
// Plain ?name=value only, never nested objects.
app.set("query parser", "simple");
app.use(securityHeaders);
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || CLIENT_ORIGINS.includes(origin));
  },
  // Lets the site, when served from another address than the API (local
  // development), send and receive the owners' cookie (utils/browserCookie.js).
  // No admin route accepts it: they need a bearer token, which the cookie can
  // only be exchanged for at /api/auth/session.
  credentials: true,
}));
// Far above what browsing the site takes, even for several people behind one
// address: only stops one address from flooding the server and the database.
app.use("/api", limitPerVisitor({
  windowMs: 5 * 60 * 1000,
  limit: 600,
  message: { error: "Too many requests" },
}));
app.use(express.json());
app.use("/api", guardInput);
app.use("/uploads", express.static(path.join(__dirname, "data", "uploads")));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/health-declarations", healthDeclarationsRouter);
app.use("/api/auth", authRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/content", contentRouter);
app.use("/api/faq", faqRouter);
app.use("/api/works", worksRouter);
app.use("/api/visits", visitsRouter);
app.use("/api/hosting-usage", hostingUsageRouter);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  // Client mistakes rejected by middleware before any route runs — chiefly
  // express.json() on a malformed body (400) or an oversized one (413) —
  // carry their own 4xx status and are flagged safe to expose. They're the
  // caller's error, not a server failure: answer with that status and keep
  // them out of the error log.
  if (error.expose && error.status >= 400 && error.status < 500) {
    const message = error.type === "entity.parse.failed" ? "Invalid JSON body" : error.message;
    return res.status(error.status).json({ error: message });
  }
  // An address with broken %-encoding, which scanners like to try.
  if (error instanceof URIError) return res.status(400).json({ error: "Invalid address" });
  console.error("Unhandled API error:", error);
  res.status(500).json({ error: "Internal server error" });
});

// A forgotten catch in one request must never take the server down for
// everyone, which is what Node does by default.
process.on("unhandledRejection", (error) => {
  console.error("Unhandled rejection:", error);
});

app.listen(PORT, () => {
  console.log(`Reut Cosmetics API running on http://localhost:${PORT}`);
});

async function runHealthRetentionSweep() {
  try {
    await purgeExpiredHealthDeclarations();
  } catch (error) {
    console.error("Health declaration retention sweep failed:", error);
  }
}

// The anonymous visitor codes are only needed during their own day.
async function runVisitorCodeSweep() {
  try {
    await purgeOldVisitorCodes();
  } catch (error) {
    console.error("Visitor code sweep failed:", error);
  }
}

function runDailySweeps() {
  void runHealthRetentionSweep();
  void runVisitorCodeSweep();
}

runDailySweeps();
const dailySweepTimer = setInterval(runDailySweeps, 24 * 60 * 60 * 1000);
dailySweepTimer.unref();

export default app;
