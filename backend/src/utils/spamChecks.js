// A field people never see (frontend/src/components/Honeypot.tsx): only a bot
// that fills in every field it finds puts anything there. "website" is its
// name on review forms opened before it was renamed.
export function isFilledByBot(body) {
  return [body?.leaveEmpty, body?.website].some((value) => typeof value === "string" && value.trim() !== "");
}

// Keep in sync with frontend/src/lib/linkFilter.ts. Endings that are also
// words ("me", "top") only count with an address after them ("t.me/x"), so a
// missing space after a full stop ("amazing.Me and...") isn't taken for one.
const LINK = /https?:\/\/|www\.|<\s*a\s|\[url|[a-z0-9-]{2,}\.(?:com|net|org|info|biz|xyz|ru|cn|co\.il)(?![a-z])|[a-z0-9-]\.[a-z]{2,}\/\S/i;

export function containsLink(text) {
  return LINK.test(text);
}
