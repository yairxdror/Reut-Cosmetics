// Keep in sync with backend/src/utils/spamChecks.js, which explains it.
const LINK = /https?:\/\/|www\.|<\s*a\s|\[url|[a-z0-9-]{2,}\.(?:com|net|org|info|biz|xyz|ru|cn|co\.il)(?![a-z])|[a-z0-9-]\.[a-z]{2,}\/\S/i;

export function containsLink(text: string): boolean {
  return LINK.test(text);
}
