export type Language = "he" | "en";

export const LANGUAGE_COOKIE_NAME = "language";

// The public pages, each built twice: in Hebrew at its own address, and in
// English under /en, so that search engines find both. A language the visitor
// chose is applied in the browser whichever of the two is open (see
// LanguageContext). Everything else (login, admin) is built in Hebrew only.
export const PUBLIC_PATHS = [
  "/",
  "/faq",
  "/care-instructions",
  "/courses",
  "/permanent-makeup",
  "/eyebrow-design",
  "/bridal-makeup",
  "/facial-waxing",
  "/works",
  "/health-declaration",
  "/privacy-policy",
  "/terms",
  "/accessibility",
] as const;
export type PublicPath = (typeof PUBLIC_PATHS)[number];

// An address on the site split into the language it is built in and the page,
// named by its Hebrew address: "/en/faq" is the English "/faq".
export function splitPath(pathname: string): { language: Language; path: string } {
  if (pathname === "/en") return { language: "en", path: "/" };
  if (pathname.startsWith("/en/")) return { language: "en", path: pathname.slice(3) };
  return { language: "he", path: pathname };
}

// The other way around. A page that isn't built in English keeps its address.
export function localizePath(href: string, language: Language): string {
  const [path, hash] = href.split("#");
  if (language === "he" || !(PUBLIC_PATHS as readonly string[]).includes(path)) return href;
  return `/en${path === "/" ? "" : path}${hash ? `#${hash}` : ""}`;
}

// Set on <html> while a saved language that differs from the one the page
// was built in is being restored (see RootDocument); globals.css hides the page meanwhile.
export const LANGUAGE_RESTORING_CLASS = "language-restoring";

const SAVED_LANGUAGE_PATTERN = new RegExp(`(?:^|; )${LANGUAGE_COOKIE_NAME}=(he|en)(?:;|$)`);

// The visitor's saved choice from the language cookie, or null if none.
export function readSavedLanguage(): Language | null {
  const match = document.cookie.match(SAVED_LANGUAGE_PATTERN);
  return match ? (match[1] as Language) : null;
}
