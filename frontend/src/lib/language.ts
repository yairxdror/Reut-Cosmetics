export type Language = "he" | "en";

export const LANGUAGE_COOKIE_NAME = "language";

// Set on <html> while a saved language that differs from the prerendered one
// is being restored (see layout.tsx); globals.css hides the page meanwhile.
export const LANGUAGE_RESTORING_CLASS = "language-restoring";

const SAVED_LANGUAGE_PATTERN = new RegExp(`(?:^|; )${LANGUAGE_COOKIE_NAME}=(he|en)(?:;|$)`);

// The visitor's saved choice from the language cookie, or null if none.
export function readSavedLanguage(): Language | null {
  const match = document.cookie.match(SAVED_LANGUAGE_PATTERN);
  return match ? (match[1] as Language) : null;
}
