import { Router } from "express";
import { receiveImage } from "../middleware/receiveImage.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { addWork, listWorks, removeWork } from "../repositories/worksRepository.js";
import { deleteImage, saveImage } from "../services/imageStorage.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { newId } from "../utils/newId.js";
import { optimizeImage, smallImage } from "../utils/optimizeImage.js";

const router = Router();

// The works page: photos of treatments done at the clinic, newest first.

// Keep in sync with WORK_SERVICES in frontend/src/components/Works.tsx.
const SERVICES = new Set(["permanentMakeup", "eyebrowDesign", "bridalMakeup", "facialWaxing"]);

// Far more than the page can comfortably show.
const MAX_WORKS = 500;

// What the page shows until the admin first adds or deletes a work. These
// photos are files of the site itself (frontend/public/works).
const SEED_WORKS = [
  { id: 1, service: "permanentMakeup" },
  { id: 2, service: "eyebrowDesign" },
  { id: 3, service: "bridalMakeup" },
  { id: 4, service: "permanentMakeup" },
].map((work) => ({ ...work, image: `/works/${work.id}.webp`, smallImage: `/works/${work.id}-small.webp` }));

router.get("/", asyncHandler(async (req, res) => {
  res.json(await listWorks(SEED_WORKS));
}));

router.post("/", requireAdmin, receiveImage, asyncHandler(async (req, res) => {
  const service = req.body?.service;
  if (!SERVICES.has(service)) {
    return res.status(400).json({ error: "Unknown service" });
  }
  if ((await listWorks(SEED_WORKS)).length >= MAX_WORKS) {
    return res.status(400).json({ error: `Up to ${MAX_WORKS} works can be shown` });
  }

  let versions;
  try {
    versions = [await optimizeImage(req.file.buffer), await smallImage(req.file.buffer)];
  } catch {
    return res.status(400).json({ error: "Image could not be processed" });
  }

  const id = newId();
  const saved = [];
  try {
    saved.push(await saveImage(`work-${id}`, versions[0]));
    saved.push(await saveImage(`work-${id}-small`, versions[1]));
    const work = { id, service, image: saved[0], smallImage: saved[1] };
    await addWork(work, SEED_WORKS);
    res.status(201).json(work);
  } catch (error) {
    await Promise.allSettled(saved.map(deleteImage));
    throw error;
  }
}));

router.delete("/:id", requireAdmin, asyncHandler(async (req, res) => {
  const removed = await removeWork(Number(req.params.id), SEED_WORKS);
  if (!removed) {
    return res.status(404).json({ error: "Work not found" });
  }
  // The work is off the page either way; a file left behind only takes space.
  for (const result of await Promise.allSettled([removed.image, removed.smallImage].map(deleteImage))) {
    if (result.status === "rejected") console.warn("Failed to remove a deleted work's image:", result.reason);
  }
  res.status(204).end();
}));

export default router;
