// Deletes old Cloud Run revisions of the API so server deploys don't pile up.
// Runs by itself after every Hosting deploy (firebase.json "postdeploy").
//
// It only touches the revisions and "fh-" traffic tags of one Cloud Run
// service. It never reads or writes Firestore or Storage, so the health
// declarations (Firestore "healthDeclarations", kept for 7 years) are out of
// its reach.
//
// Always kept:
// - the newest KEEP_NEWEST revisions (the live one plus rollback targets),
// - any revision that receives traffic or is the latest created/ready one,
// - any revision with a tag that wasn't made by Firebase (not "fh-"),
// - any revision pinned by a site version Hosting still stores, so rolling
//   the site back never sends /api to a deleted revision.
//
// The other deploy leftovers are deleted by Google Cloud itself (set once):
// - bucket run-sources-reut-cosmetics-67df5-me-west1: lifecycle rule deletes
//   uploaded deploy sources under services/ after 3 days,
// - Artifact Registry repo cloud-run-source-deploy (me-west1): cleanup policy
//   keeps the 5 newest images and deletes older ones after 7 days,
// - Hosting site reut-cosmetics-67df5: keeps the newest 10 site versions.
//
// A failure is printed as a warning and never fails the deploy.
// Usage: node backend/scripts/prune-deployments.mjs [--dry-run]
// Account: CLOUDSDK_CORE_ACCOUNT if set, else a signed-in gcloud service
// account of this project, else the active gcloud account.
import { execSync } from "node:child_process";

const PROJECT = "reut-cosmetics-67df5";
const REGION = "me-west1";
const SERVICE = "reut-cosmetics-api";
const SITE = "reut-cosmetics-67df5";
const KEEP_NEWEST = 3;
const FIREBASE_TAG_PREFIX = "fh-";

const dryRun = process.argv.includes("--dry-run");
let accountFlag = "";

// gcloud is a .cmd file on Windows, so it has to go through a shell. Every
// argument here is a constant or a revision/tag name, none need quoting.
function gcloud(args) {
  return execSync(["gcloud", ...args, `--project=${PROJECT}`, accountFlag].join(" "), {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

// User accounts often lack the quota permission the Hosting API needs, while
// the project's own service account has it, so prefer that one when present.
function pickServiceAccount() {
  if (process.env.CLOUDSDK_CORE_ACCOUNT) return null;
  return gcloud(["auth", "list", "--format=value(account)"])
    .split(/\r?\n/)
    .map((account) => account.trim())
    .find((account) => account.endsWith(`@${PROJECT}.iam.gserviceaccount.com`));
}

async function tagsPinnedBySiteVersions() {
  const token = gcloud(["auth", "print-access-token"]);
  const pinned = new Set();
  let pageToken = "";
  do {
    const url = `https://firebasehosting.googleapis.com/v1beta1/sites/${SITE}/versions?pageSize=100${pageToken ? `&pageToken=${pageToken}` : ""}`;
    const headers = { Authorization: `Bearer ${token}` };
    if (!accountFlag && !process.env.CLOUDSDK_CORE_ACCOUNT?.endsWith(".iam.gserviceaccount.com")) {
      headers["x-goog-user-project"] = PROJECT;
    }
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`listing Hosting versions failed: HTTP ${response.status}`);
    const body = await response.json();
    for (const version of body.versions ?? []) {
      if (version.status !== "FINALIZED" && version.status !== "CREATED") continue;
      for (const rewrite of version.config?.rewrites ?? []) {
        if (rewrite.run?.serviceId === SERVICE && rewrite.run.tag) pinned.add(rewrite.run.tag);
      }
    }
    pageToken = body.nextPageToken ?? "";
  } while (pageToken);
  return pinned;
}

async function main() {
  const serviceAccount = pickServiceAccount();
  if (serviceAccount) accountFlag = `--account=${serviceAccount}`;
  const pinnedTags = await tagsPinnedBySiteVersions();
  const service = JSON.parse(gcloud(["run", "services", "describe", SERVICE, `--region=${REGION}`, "--format=json"]));
  const revisions = JSON.parse(gcloud(["run", "revisions", "list", `--service=${SERVICE}`, `--region=${REGION}`, "--format=json"]))
    .map((revision) => ({ name: revision.metadata.name, created: revision.metadata.creationTimestamp }))
    .sort((a, b) => b.created.localeCompare(a.created));

  const keepReasons = new Map();
  const keep = (name, reason) => name && !keepReasons.has(name) && keepReasons.set(name, reason);
  revisions.slice(0, KEEP_NEWEST).forEach((revision) => keep(revision.name, "newest"));
  keep(service.status?.latestReadyRevisionName, "latest ready");
  keep(service.status?.latestCreatedRevisionName, "latest created");

  const tagsByRevision = new Map();
  for (const target of [...(service.spec?.traffic ?? []), ...(service.status?.traffic ?? [])]) {
    if (!target.revisionName) continue;
    if (target.percent > 0) keep(target.revisionName, "receives traffic");
    if (!target.tag) continue;
    if (!target.tag.startsWith(FIREBASE_TAG_PREFIX)) keep(target.revisionName, `manual tag ${target.tag}`);
    if (pinnedTags.has(target.tag)) keep(target.revisionName, `pinned by a stored site version (${target.tag})`);
    const tags = tagsByRevision.get(target.revisionName) ?? new Set();
    tagsByRevision.set(target.revisionName, tags.add(target.tag));
  }

  const doomed = revisions.filter((revision) => !keepReasons.has(revision.name));
  for (const revision of revisions) {
    const reason = keepReasons.get(revision.name);
    console.log(`  ${reason ? "keep  " : "delete"} ${revision.name}  ${revision.created.slice(0, 10)}${reason ? `  (${reason})` : ""}`);
  }
  if (!doomed.length) {
    console.log("prune-deployments: nothing to delete.");
    return;
  }
  if (dryRun) {
    console.log(`prune-deployments: dry run, would delete ${doomed.length} revision(s).`);
    return;
  }

  const doomedTags = doomed.flatMap((revision) => [...(tagsByRevision.get(revision.name) ?? [])]);
  if (doomedTags.length) {
    gcloud(["run", "services", "update-traffic", SERVICE, `--region=${REGION}`, `--remove-tags=${doomedTags.join(",")}`, "--quiet"]);
  }
  for (const revision of doomed) {
    gcloud(["run", "revisions", "delete", revision.name, `--region=${REGION}`, "--quiet"]);
  }
  console.log(`prune-deployments: deleted ${doomed.length} old revision(s).`);
}

try {
  await main();
} catch (error) {
  console.warn(`prune-deployments: skipped, ${error.stderr?.trim() || error.message}`);
}
