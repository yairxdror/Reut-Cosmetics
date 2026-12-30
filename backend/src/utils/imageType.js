// What the file really is, by its first bytes. The type a browser declares
// comes from the sender and could be anything.
export function isAllowedImage(buffer) {
  const text = (start, end) => buffer.toString("latin1", start, end);
  return (
    text(0, 3) === "\xFF\xD8\xFF" ||
    text(0, 8) === "\x89PNG\r\n\x1A\n" ||
    (text(0, 4) === "RIFF" && text(8, 12) === "WEBP")
  );
}
