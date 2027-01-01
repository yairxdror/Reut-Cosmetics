import { Router } from "express";
import crypto from "crypto";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
  addHealthDeclaration,
  listHealthDeclarations,
  purgeHealthDeclarationsBefore,
} from "../repositories/healthDeclarationsRepository.js";
import { isValidIsraeliId, isValidIsraeliPhone } from "../utils/israeliValidation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { toSingleLine } from "../utils/cleanText.js";
import { limitEveryone, limitPerVisitor } from "../utils/clientAddress.js";
import { newId } from "../utils/newId.js";
import { isFilledByBot } from "../utils/spamChecks.js";

const router = Router();

const submitLimiter = limitPerVisitor({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: { error: "Too many submissions. Please try again later." },
});

// Only declarations actually saved count, so failed attempts can't use it up.
const allSubmissionsLimiter = limitEveryone({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  skipFailedRequests: true,
  message: { error: "Too many submissions. Please try again later." },
});

const ENCRYPTION_KEY_HEX = process.env.HEALTH_DATA_ENCRYPTION_KEY;
if (!ENCRYPTION_KEY_HEX || Buffer.from(ENCRYPTION_KEY_HEX, "hex").length !== 32) {
  throw new Error(
    "HEALTH_DATA_ENCRYPTION_KEY must be set to a 32-byte hex string (64 hex characters). " +
      "Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
  );
}
const ENCRYPTION_KEY = Buffer.from(ENCRYPTION_KEY_HEX, "hex");

// The form (HealthDeclarationForm.tsx) stops typing at the same lengths.
const MAX_NAME_LENGTH = 100;
const MAX_NUMBER_LENGTH = 30;
const MAX_DETAIL_LENGTH = 1000;
const MAX_SEARCH_LENGTH = 100;

// Letters of any language with what goes between them ("אל-עלי", "O'Brien"),
// a little wider than what the form lets through. No digits, links or markup.
const FULL_NAME = /^(?=.*\p{L})[\p{L}\p{M}\s'’׳"״.־-]{2,}$/u;

const YES_NO_QUESTION_IDS = [
  "allergies",
  "skinConditionAtSite",
  "slowHealing",
  "pregnant",
  "regularMedication",
  "underInfluence",
  "g6pdDeficiency",
  "seborrheaPsoriasis",
  "roaccutane",
  "hormoneTherapy",
];
// Asked by the current form, but a page opened before the question was added
// doesn't send it: that declaration is still accepted, without an answer.
const LATER_QUESTION_IDS = ["breastfeeding"];

function encryptPayload(payload) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", ENCRYPTION_KEY, iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return {
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    ciphertext: ciphertext.toString("base64"),
  };
}

export function decryptSubmission(record) {
  const decipher = crypto.createDecipheriv("aes-256-gcm", ENCRYPTION_KEY, Buffer.from(record.iv, "base64"));
  decipher.setAuthTag(Buffer.from(record.authTag, "base64"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(record.ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
  return { id: record.id, submittedAt: record.submittedAt, ...JSON.parse(plaintext) };
}

// A record that was encrypted under a since-rotated HEALTH_DATA_ENCRYPTION_KEY
// fails AES-GCM's auth-tag check here. Isolate that per record — one
// undecryptable submission must not 500 the whole admin list and hide every
// other (readable) one along with it.
function safeDecryptSubmission(record) {
  try {
    return decryptSubmission(record);
  } catch (err) {
    console.error(`Failed to decrypt health declaration ${record.id}:`, err.message);
    return null;
  }
}

const RETENTION_YEARS = 7;

// This request-level sweep complements the startup/daily sweep and Firestore
// TTL. Keeping it here also covers local file-backed development instances.
export async function purgeExpiredHealthDeclarations() {
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - RETENTION_YEARS);
  await purgeHealthDeclarationsBefore(cutoff.toISOString());
}

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

router.get("/", requireAdmin, asyncHandler(async (req, res) => {
  await purgeExpiredHealthDeclarations();

  const submissions = await listHealthDeclarations();
  const sorted = [...submissions].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  const decrypted = sorted.map(safeDecryptSubmission).filter((s) => s !== null);

  // Names are only ever available in plaintext after decryption, so the
  // search necessarily happens post-decrypt rather than against the stored
  // (encrypted) records directly. Matches by name or submission date — both
  // locale renderings are included since the admin UI displays he-IL/en-US
  // dates depending on the site language, and the admin may type either.
  // "." and "/" are treated as interchangeable date separators (normalized
  // to "-") so e.g. "20/8" matches the he-IL-rendered "20.8.2026".
  const normalizeDateSeparators = (value) => value.replace(/[./]/g, "-");
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, MAX_SEARCH_LENGTH).toLowerCase() : "";
  const normalizedSearch = normalizeDateSeparators(search);
  const filtered = search
    ? decrypted.filter((s) => {
        if (s.fullName.toLowerCase().includes(search)) return true;
        const submittedDate = new Date(s.submittedAt);
        const dateStrings = [
          s.submittedAt,
          submittedDate.toLocaleDateString("he-IL"),
          submittedDate.toLocaleDateString("en-US"),
        ];
        return dateStrings.some((value) => normalizeDateSeparators(value.toLowerCase()).includes(normalizedSearch));
      })
    : decrypted;

  const offset = Math.max(0, Number(req.query.offset) || 0);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.limit) || DEFAULT_PAGE_SIZE));
  const page = filtered.slice(offset, offset + limit);

  res.json({
    items: page,
    total: filtered.length,
    hasMore: offset + page.length < filtered.length,
  });
}));

router.post("/", submitLimiter, allSubmissionsLimiter, asyncHandler(async (req, res) => {
  // Answered like any other bad submission, so the bot learns nothing.
  if (isFilledByBot(req.body)) {
    return res.status(400).json({ error: "Invalid submission" });
  }

  const {
    answers,
    details,
    healthDeclarationConfirmed,
    agreementAccepted,
    privacyConsentAccepted,
  } = req.body || {};

  // The JSON body can carry any type here, and one stored non-string name would
  // take down the whole admin list: React can't render an object, and search
  // calls toLowerCase on it.
  const isFilledString = (value) => typeof value === "string" && value.trim() !== "";
  if (![req.body?.fullName, req.body?.idNumber, req.body?.phone].every(isFilledString)) {
    return res.status(400).json({ error: "fullName, idNumber and phone are required" });
  }
  const [fullName, idNumber, phone] = [req.body.fullName, req.body.idNumber, req.body.phone].map(toSingleLine);

  if (fullName.length > MAX_NAME_LENGTH || idNumber.length > MAX_NUMBER_LENGTH || phone.length > MAX_NUMBER_LENGTH) {
    return res.status(400).json({ error: "fullName, idNumber or phone is too long" });
  }

  if (!FULL_NAME.test(fullName)) {
    return res.status(400).json({ error: "Invalid full name" });
  }

  if (!isValidIsraeliId(idNumber)) {
    return res.status(400).json({ error: "Invalid Israeli ID number" });
  }

  if (!isValidIsraeliPhone(phone)) {
    return res.status(400).json({ error: "Invalid Israeli phone number" });
  }

  if (!answers || YES_NO_QUESTION_IDS.some((id) => answers[id] !== "yes" && answers[id] !== "no")) {
    return res.status(400).json({ error: "All health questions must be answered" });
  }

  if (LATER_QUESTION_IDS.some((id) => ![undefined, "yes", "no"].includes(answers[id]))) {
    return res.status(400).json({ error: "Invalid answer" });
  }
  const questionIds = [...YES_NO_QUESTION_IDS, ...LATER_QUESTION_IDS.filter((id) => answers[id] !== undefined)];

  const missingDetails = questionIds.filter((id) =>
    answers[id] === "yes" && (typeof details?.[id] !== "string" || !details[id].trim())
  );
  if (missingDetails.length > 0) {
    return res.status(400).json({ error: "Details are required for Yes answers", fields: missingDetails });
  }

  // Only the form's own questions are kept, whatever else the request holds.
  const knownAnswers = Object.fromEntries(questionIds.map((id) => [id, answers[id]]));
  const knownDetails = Object.fromEntries(
    questionIds.filter((id) => typeof details?.[id] === "string").map((id) => [id, details[id]])
  );
  if (Object.values(knownDetails).some((detail) => detail.length > MAX_DETAIL_LENGTH)) {
    return res.status(400).json({ error: `Details must be under ${MAX_DETAIL_LENGTH} characters` });
  }

  if (healthDeclarationConfirmed !== true) {
    return res.status(400).json({ error: "Health declaration must be confirmed" });
  }

  if (agreementAccepted !== true) {
    return res.status(400).json({ error: "Agreement must be accepted" });
  }

  if (privacyConsentAccepted !== true) {
    return res.status(400).json({ error: "Privacy consent must be accepted" });
  }

  await purgeExpiredHealthDeclarations();

  const submittedAt = new Date().toISOString();
  const expiresAtDate = new Date(submittedAt);
  expiresAtDate.setFullYear(expiresAtDate.getFullYear() + RETENTION_YEARS);
  const expiresAt = expiresAtDate.toISOString();
  const encrypted = encryptPayload({
    fullName,
    idNumber,
    phone,
    answers: knownAnswers,
    details: knownDetails,
    healthDeclarationConfirmed,
    agreementAccepted,
    privacyConsentAccepted,
    privacyConsentAt: submittedAt,
    privacyNoticeVersion: "2027-01-01",
  });

  const record = {
    id: newId(),
    submittedAt,
    expiresAt,
    ...encrypted,
  };

  await addHealthDeclaration(record);

  res.status(201).json({ id: record.id, submittedAt });
}));

export default router;
