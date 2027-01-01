import { Router } from "express";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { getFirebaseStorageBucket, getGoogleAccessToken, isFirebaseBackendEnabled } from "../services/firebaseAdmin.js";
import { loadHostingUsage } from "../services/hostingUsage.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

const REGION = "me-west1";
// Where `gcloud run deploy --source` keeps the server's images.
const IMAGE_REPOSITORY = `locations/${REGION}/repositories/cloud-run-source-deploy`;

// Every opening of the tab asks Google again. Only requests that arrive while
// one is still being answered share its answer.
let loading = null;

async function loadUploadedBytes() {
  const [files] = await getFirebaseStorageBucket().getFiles();
  return files.reduce((total, file) => total + Number(file.metadata.size ?? 0), 0);
}

async function loadUsage(projectId) {
  return loadHostingUsage({
    projectId,
    region: REGION,
    // Cloud Run sets K_SERVICE to the service's own name.
    service: process.env.K_SERVICE || "reut-cosmetics-api",
    imageRepository: IMAGE_REPOSITORY,
    accessToken: await getGoogleAccessToken(),
    loadUploadedBytes,
  });
}

// What the site uses on Google Cloud and what it costs, for the admin
// dashboard. Only the live server has a Google Cloud project to ask about.
router.get("/", requireAdmin, asyncHandler(async (req, res) => {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!isFirebaseBackendEnabled() || !projectId) {
    // The code tells this apart from a 503 of a live server that is down.
    return res.status(503).json({ code: "LIVE_ONLY", error: "Hosting usage is only available on the live server" });
  }
  loading ??= loadUsage(projectId).finally(() => {
    loading = null;
  });
  const usage = await loading;
  res.set("Cache-Control", "no-store");
  res.json(usage);
}));

export default router;
