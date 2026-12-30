// Adds a Content-Security-Policy to every exported page: the browser then
// runs only the site's own script files and the inline scripts Next put in
// that very page (each listed by its hash), and talks only to the addresses
// below. A script an attacker managed to slip into a page wouldn't run, and
// couldn't send anything out.
//
// It is a <meta> in each page rather than a header in firebase.json because
// the inline scripts, and so their hashes, differ per page and per build.
// Framing can only be controlled by a header; that one is in firebase.json.
//
// Something new from another site (an image host, an embed, analytics) needs
// its address here, or the browser blocks it on the live site only.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;

function policyFor(html) {
  const hashes = [...html.matchAll(INLINE_SCRIPT)].map(
    ([, code]) => `'sha256-${crypto.createHash("sha256").update(code).digest("base64")}'`
  );
  return [
    "default-src 'self'",
    `script-src 'self' ${[...new Set(hashes)].join(" ")}`.trim(),
    // React sets style attributes all over the page.
    "style-src 'self' 'unsafe-inline'",
    // Photos the admin uploads are served by Firebase Storage.
    "img-src 'self' data: blob: https://firebasestorage.googleapis.com",
    "connect-src 'self'",
    // The map.
    "frame-src https://www.google.com",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");
}

export function addContentSecurityPolicy(outDir) {
  let pages = 0;
  for (const entry of fs.readdirSync(outDir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
    const file = path.join(entry.parentPath, entry.name);
    const html = fs.readFileSync(file, "utf8");
    // First in <head>: it only applies to what comes after it.
    const withPolicy = html.replace(/<head[^>]*>/, (head) => `${head}<meta http-equiv="Content-Security-Policy" content="${policyFor(html)}"/>`);
    if (withPolicy === html) throw new Error(`no <head> to add the Content-Security-Policy to: ${file}`);
    fs.writeFileSync(file, withPolicy);
    pages += 1;
  }
  return pages;
}
