import { Router } from "express";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { getGoogleAccessToken, isFirebaseBackendEnabled } from "../services/firebaseAdmin.js";
import { loadHostingUsage } from "../services/hostingUsage.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

// Where `gcloud run deploy --source` keeps the server's images.
const IMAGE_REPOSITORY = "locations/me-west1/repositories/cloud-run-source-deploy";

// Google's own numbers lag by minutes, so opening the window again shortly
// after doesn't need to ask it again.
const CACHE_MS = 5 * 60 * 1000;
let cached = null;

// What the site uses on Google Cloud and what it costs, for the admin
// dashboard. Only the live server has a Google Cloud project to ask about.
router.get("/", requireAdmin, asyncHandler(async (req, res) => {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!isFirebaseBackendEnabled() || !projectId) {
    // The code tells this apart from a 503 of a live server that is down.
    return res.status(503).json({ code: "LIVE_ONLY", error: "Hosting usage is only available on the live server" });
  }
  if (!cached || Date.now() - cached.loadedAt > CACHE_MS) {
    const usage = await loadHostingUsage({
      projectId,
      imageRepository: IMAGE_REPOSITORY,
      accessToken: await getGoogleAccessToken(),
    });
    cached = { usage, loadedAt: Date.now() };
  }
  res.json(cached.usage);
}));

export default router;
