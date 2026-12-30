import crypto from "node:crypto";

// A numeric id that still sorts by time of creation. The time alone isn't
// enough: of two forms sent in the same millisecond, one would be lost.
export function newId() {
  return Date.now() * 1000 + crypto.randomInt(1000);
}
