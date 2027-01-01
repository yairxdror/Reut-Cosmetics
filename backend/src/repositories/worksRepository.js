import path from "node:path";
import { fileURLToPath } from "node:url";
import { FieldValue } from "firebase-admin/firestore";
import { getFirestoreDb, isFirebaseBackendEnabled } from "../services/firebaseAdmin.js";
import { readJsonFile, writeJsonFile } from "../services/jsonFileStore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "works.json");
// One document for the whole list, in the order shown: the page always needs
// all of it, and an empty list stays empty instead of starting over.
const FIRESTORE_DOCUMENT = "site/works";

// seedWorks: the list until the first change to it.
export async function listWorks(seedWorks) {
  if (!isFirebaseBackendEnabled()) return readJsonFile(DATA_FILE, seedWorks);
  const snapshot = await getFirestoreDb().doc(FIRESTORE_DOCUMENT).get();
  return snapshot.exists ? snapshot.data().items : structuredClone(seedWorks);
}

// Saves what `change` makes of the list. In a transaction, so that two changes
// at the same moment are both kept.
async function changeWorks(seedWorks, change) {
  if (!isFirebaseBackendEnabled()) {
    await writeJsonFile(DATA_FILE, change(await readJsonFile(DATA_FILE, seedWorks)));
    return;
  }
  const reference = getFirestoreDb().doc(FIRESTORE_DOCUMENT);
  await getFirestoreDb().runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    const items = change(snapshot.exists ? snapshot.data().items : structuredClone(seedWorks));
    transaction.set(reference, { items, updatedAt: FieldValue.serverTimestamp() });
  });
}

export function addWork(work, seedWorks) {
  return changeWorks(seedWorks, (works) => [work, ...works]);
}

// The work removed, or undefined if there is none with this id.
export async function removeWork(id, seedWorks) {
  let removed;
  await changeWorks(seedWorks, (works) => {
    removed = works.find((work) => work.id === id);
    return works.filter((work) => work.id !== id);
  });
  return removed;
}
