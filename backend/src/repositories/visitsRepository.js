import path from "node:path";
import { fileURLToPath } from "node:url";
import { FieldValue } from "firebase-admin/firestore";
import { getFirestoreDb, isFirebaseBackendEnabled } from "../services/firebaseAdmin.js";
import { readJsonFile, writeJsonFile } from "../services/jsonFileStore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "visits.json");
const COLLECTION = "visitDays";
const VISITORS_SUBCOLLECTION = "visitors";
// gRPC status Firestore returns when create() finds the document already there.
const ALREADY_EXISTS = 6;

// One document per Israel-time calendar day ("2026-12-09") holding only
// totals: page views, unique visitors and views per page. Telling whether a
// view comes from a visitor already counted that day needs that day's
// anonymous visitor codes, kept apart (a subcollection, or a list in the
// local file) and deleted once the day is over — see purgeVisitorCodes.

// The local JSON file is read, changed and written back as a whole, so
// overlapping requests are run one at a time to keep one from overwriting
// another's count.
let localQueue = Promise.resolve();
function withLocalFile(change) {
  const run = localQueue.then(async () => {
    const data = await readJsonFile(DATA_FILE, { days: {} });
    const result = await change(data);
    await writeJsonFile(DATA_FILE, data);
    return result;
  });
  localQueue = run.catch(() => {});
  return run;
}

export async function recordVisit({ date, pageKey, visitorCode }) {
  if (!isFirebaseBackendEnabled()) {
    await withLocalFile((data) => {
      const day = (data.days[date] ||= { date, views: 0, visitors: 0, pages: {}, visitorCodes: [] });
      day.views += 1;
      day.pages[pageKey] = (day.pages[pageKey] || 0) + 1;
      if (day.visitorCodes && !day.visitorCodes.includes(visitorCode)) {
        day.visitorCodes.push(visitorCode);
        day.visitors += 1;
      }
    });
    return;
  }

  const dayRef = getFirestoreDb().collection(COLLECTION).doc(date);
  let isNewVisitor = false;
  try {
    await dayRef.collection(VISITORS_SUBCOLLECTION).doc(visitorCode).create({});
    isNewVisitor = true;
  } catch (error) {
    if (error?.code !== ALREADY_EXISTS) throw error;
  }
  await dayRef.set(
    {
      date,
      views: FieldValue.increment(1),
      ...(isNewVisitor ? { visitors: FieldValue.increment(1) } : {}),
      pages: { [pageKey]: FieldValue.increment(1) },
      // Cleared by purgeVisitorCodes. A day is only written to while it is
      // the current day, and only purged once it is at least two days old,
      // so this never undoes a purge.
      visitorCodesPurged: false,
    },
    { merge: true }
  );
}

// Totals for every recorded day up to `toDate` (inclusive, "YYYY-MM-DD"),
// oldest first. Days with no visits are simply absent.
export async function listVisitDays(toDate) {
  const toTotals = (day) => ({
    date: day.date,
    views: day.views || 0,
    visitors: day.visitors || 0,
    pages: day.pages || {},
  });

  if (!isFirebaseBackendEnabled()) {
    const data = await readJsonFile(DATA_FILE, { days: {} });
    return Object.values(data.days)
      .filter((day) => day.date <= toDate)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(toTotals);
  }

  const snapshot = await getFirestoreDb()
    .collection(COLLECTION)
    .where("date", "<=", toDate)
    .orderBy("date", "asc")
    .get();
  return snapshot.docs.map((doc) => toTotals(doc.data()));
}

// Deletes the anonymous visitor codes of every day before `beforeDate`,
// keeping only that day's totals. Returns how many days were purged.
export async function purgeVisitorCodes(beforeDate) {
  if (!isFirebaseBackendEnabled()) {
    // Read first, so a check that finds nothing to purge (the usual case at
    // every server start) doesn't write, or create, the file.
    const current = await readJsonFile(DATA_FILE, { days: {} });
    if (!Object.values(current.days).some((day) => day.date < beforeDate && day.visitorCodes)) return 0;
    return withLocalFile((data) => {
      let purged = 0;
      for (const day of Object.values(data.days)) {
        if (day.date < beforeDate && day.visitorCodes) {
          delete day.visitorCodes;
          purged += 1;
        }
      }
      return purged;
    });
  }

  const db = getFirestoreDb();
  const snapshot = await db.collection(COLLECTION).where("visitorCodesPurged", "==", false).get();
  let purged = 0;
  for (const doc of snapshot.docs) {
    if (doc.id >= beforeDate) continue;
    await db.recursiveDelete(doc.ref.collection(VISITORS_SUBCOLLECTION));
    await doc.ref.update({ visitorCodesPurged: true });
    purged += 1;
  }
  return purged;
}
