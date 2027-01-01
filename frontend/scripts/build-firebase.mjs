// Builds the Firebase Hosting static export (frontend/out) inside the Linux
// dev container. `firebase deploy` runs this automatically (see the
// "predeploy" entry in firebase.json); by hand:
//   node frontend/scripts/build-firebase.mjs
//
// Why not a plain `next build` on the host: on Windows, Next writes each
// page's prefetch file to a nested path (faq/__next.faq/__PAGE__.txt) while
// the browser requests the flat one (faq/__next.faq.__PAGE__.txt), so every
// page logs 404s and loses link prefetching. The Linux build writes them
// correctly. Building at deploy time also means a stale out/ left over from
// older code can never be deployed by accident.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { addContentSecurityPolicy } from "./add-csp.mjs";

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = path.dirname(frontendDir);
const outDir = path.join(frontendDir, "out");

function docker(args) {
  execFileSync("docker", ["compose", ...args], { cwd: repoDir, stdio: "inherit" });
}

// Hosting passes on to the server only the addresses firebase.json lists, so
// scanners probing made-up /api addresses never reach it. An address added to
// the server but not to that list would answer 404 on the live site only.
const { hosting } = JSON.parse(fs.readFileSync(path.join(repoDir, "firebase.json"), "utf8"));
const serverRules = hosting
  .flatMap((site) => site.rewrites ?? [])
  .filter((rewrite) => rewrite.run)
  .map((rewrite) => rewrite.source);
const serverCode = fs.readFileSync(path.join(repoDir, "backend", "src", "index.js"), "utf8");
const unlisted = [...serverCode.matchAll(/^app\.\w+\(\s*"(\/[^"]+)"/gm)]
  .map((match) => match[1])
  // Checks that run before every address, not an address of their own.
  .filter((address) => address !== "/api")
  .filter((address) => !serverRules.some((rule) => path.posix.matchesGlob(`${address}/x`, rule)));
if (unlisted.length) {
  console.error(`firebase.json doesn't pass these server addresses on (add them to the /api rewrite): ${unlisted.join(", ")}`);
  process.exit(1);
}

// Only src/ and public/ are bind-mounted into the container; next.config.ts,
// package.json and node_modules come from the image, so bring it up to date.
docker(["build", "frontend"]);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir);
docker([
  "run", "--rm", "--no-deps",
  "-e", "FIREBASE_HOSTING=true",
  "-v", `${outDir}:/export`,
  "frontend",
  "sh", "-c", "npx next build && cp -r out/. /export/",
]);

console.log(`Content-Security-Policy added to ${addContentSecurityPolicy(outDir)} pages`);

// Refuse to hand a broken export to `firebase deploy`.
const problems = [];
if (!fs.existsSync(path.join(outDir, "index.html"))) problems.push("out/index.html is missing");
for (const entry of fs.readdirSync(outDir, { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory() && entry.name.startsWith("__next.")) {
    problems.push(`nested prefetch folder: ${path.relative(outDir, path.join(entry.parentPath, entry.name))}`);
  }
  if (entry.isFile() && entry.name.endsWith(".js")) {
    const file = path.join(entry.parentPath, entry.name);
    if (fs.readFileSync(file, "utf8").includes("localhost:4001")) {
      problems.push(`points at the local dev API: ${path.relative(outDir, file)}`);
    }
  }
}
if (problems.length) {
  console.error(`\nFirebase build check failed:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
// Lists taken from the live site during the build (src/lib/publishedData.ts).
for (const [page, item] of [["faq.html", "faq-item"], ["works.html", "works-item"]]) {
  if (!fs.readFileSync(path.join(outDir, page), "utf8").includes(`class="${item}"`)) {
    console.warn(`\nNote: ${page} was built without its list (the live site didn't answer); visitors still get it.`);
  }
}
console.log("\nFirebase build ready in frontend/out");
