import sharp from "sharp";

const MAX_IMAGE_DIMENSION = 1920;
const TARGET_IMAGE_SIZE_BYTES = 850 * 1024;
// Room for the full-size photos of today's phones (48 megapixels).
const MAX_INPUT_PIXELS = 60_000_000;

// The photo as WebP, turned the right way up and without the details the
// phone saved in it (place, time, device).
function toWebp(buffer, size, quality) {
  return sharp(buffer, { failOn: "error", limitInputPixels: MAX_INPUT_PIXELS })
    .rotate()
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .webp({ quality, effort: 4, smartSubsample: true })
    .toBuffer();
}

// The largest and sharpest version that still loads fast.
export async function optimizeImage(buffer) {
  const sizes = [MAX_IMAGE_DIMENSION, 1600, 1400];
  const qualities = [84, 78, 72];
  let optimized;

  for (const size of sizes) {
    for (const quality of qualities) {
      optimized = await toWebp(buffer, size, quality);
      if (optimized.length <= TARGET_IMAGE_SIZE_BYTES) return optimized;
    }
  }

  return optimized;
}

// A small copy, for a page that shows many photos at once.
export function smallImage(buffer) {
  return toWebp(buffer, 800, 78);
}
