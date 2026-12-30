const BLOCKED_TERMS = [
  // Hebrew
  "זונה",
  "שרמוטה",
  "זין",
  "בולבול",
  "ציצים",
  "חרא",
  "מזדיין",
  "מזדיינת",
  "תזדיין",
  "מוצצת",
  "מניאק",
  "מנייאקית",
  "מניאקית",
  "בן זונה",
  "בת זונה",
  "בן כלב",
  "כלבה",
  "סעמק",
  "תמותי",
  "ארצח",
  "אהרוג",
  "אדקור",
  "אחנוק",
  "אחסל אותך",
  "אקרע אותך",
  "מפגר",
  "מפגרת",
  "לך תזדיין",
  "טיפשה",
  // Hebrew slang transliterated in Latin letters
  "zonah",
  "zona",
  "sharmuta",
  "kus",
  "zayin",
  "manyak",
  // English
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "cunt",
  "dick",
  "whore",
  "slut",
  "faggot",
  "motherfucker",
  "pussy",
  "cock",
  "nigger",
  "nigga",
  "retard",
  "kill you",
  "murder you",
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Only the left edge is boundary-checked, so inflected/suffixed forms
// (e.g. "fucking", "bitches", "זונות") are still caught.
const PROFANITY_REGEX = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${BLOCKED_TERMS.map(escapeRegex).join("|")})`,
  "giu"
);

// Without vowel marks, invisible characters and look-alike letter forms
// ("ｆｕｃｋ"), which would otherwise split or disguise a word.
function toPlainLetters(text: string): string {
  return text.normalize("NFKC").replace(/[\p{M}\p{Cf}]/gu, "");
}

export function containsProfanity(text: string): boolean {
  if (!text) return false;
  PROFANITY_REGEX.lastIndex = 0;
  return PROFANITY_REGEX.test(toPlainLetters(text));
}
