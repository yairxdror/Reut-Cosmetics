// Characters that no one types into a field on purpose, used to break a page,
// hide text or get around a filter: control characters (all but tab and new
// line), zero-width ones, and those that reverse the order text is shown in.
// The joiner inside emoji (U+200D) and the plain direction marks (U+200E,
// U+200F), which Hebrew keyboards and WhatsApp insert, are left alone.
const HIDDEN_CHARACTERS =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u180E\u200B\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB\u{E0000}-\u{E007F}]/gu;

// Marks piled on one letter ("zalgo" text) spill over the rest of the page.
// Hebrew with vowels and cantillation needs no more than four.
const PILED_MARKS = /(\p{M}{4})\p{M}+/gu;

export function cleanText(value) {
  return value
    // Half of a surrogate pair is not valid text, and the database refuses it.
    .toWellFormed()
    .replace(/\r\n?/g, "\n")
    .replace(HIDDEN_CHARACTERS, "")
    .normalize("NFC")
    .replace(PILED_MARKS, "$1");
}

// For a field that is one line on the page (a name, a phone number). The
// direction marks that come along when pasting from WhatsApp go too.
export function toSingleLine(value) {
  return value.replace(/[\u200E\u200F]/g, "").replace(/\s+/g, " ").trim();
}
