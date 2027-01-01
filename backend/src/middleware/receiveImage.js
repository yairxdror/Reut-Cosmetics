import multer from "multer";
import { isAllowedImage } from "../utils/imageType.js";

const MAX_UPLOAD_SIZE_BYTES = 15 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      cb(new Error("INVALID_FILE_TYPE"));
      return;
    }
    cb(null, true);
  },
  limits: { fileSize: MAX_UPLOAD_SIZE_BYTES, files: 1, fields: 5 },
});

// For routes that take one image, in the form field "image": the route runs
// only with a real image in req.file.
//
// Wrapping multer's callback form (rather than relying on a downstream 4-arg
// error handler) keeps its error handling scoped to these routes, instead of
// a global middleware that every other route's errors would also flow through.
export function receiveImage(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (err) {
      const message =
        err.message === "INVALID_FILE_TYPE"
          ? "Only JPEG, PNG or WebP images are allowed"
          : err.code === "LIMIT_FILE_SIZE"
            ? "Image must be under 15MB"
            : "Upload failed";
      return res.status(400).json({ error: message });
    }
    if (!req.file) {
      return res.status(400).json({ error: "No image file provided" });
    }
    if (!isAllowedImage(req.file.buffer)) {
      return res.status(400).json({ error: "Only JPEG, PNG or WebP images are allowed" });
    }
    next();
  });
}
