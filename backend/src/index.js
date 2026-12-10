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
import visitsRouter, { purgeOldVisitorCodes } from "./routes/visits.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;
const CLIENT_ORIGINS = (process.env.CLIENT_ORIGIN || "http://localhost:3001")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || CLIENT_ORIGINS.includes(origin));
  },
  // Lets the site, when served from another address than the API (local
  // development), send and receive the visit counter's opt-out cookie
  // (utils/visitOptOut.js). Nothing here signs in with cookies: the admin
  // uses a bearer token.
  credentials: true,
}));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "data", "uploads")));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/health-declarations", healthDeclarationsRouter);
app.use("/api/auth", authRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/content", contentRouter);
app.use("/api/faq", faqRouter);
app.use("/api/visits", visitsRouter);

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
  console.error("Unhandled API error:", error);
  res.status(500).json({ error: "Internal server error" });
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
