import "server-only";
import { createHash, randomInt } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { privacy } from "@/content/policies";
import type { Enquiry } from "@/lib/enquiry/schema";
import { removePictures, storePictures } from "./pictures";
import { database } from "./services";

const HOUR = 3_600_000;
const PER_VISITOR = 5;
const PER_SITE = 120;

/** No letters or digits that are easily mixed up when read out on the phone. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const newReference = () => `AF-${Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/**
 * Counts attempts for this hour, per visitor and for the whole site. The
 * visitor's address is stored only as a scrambled code, and expires.
 */
async function withinLimits(address: string) {
  const db = database();
  const hour = Math.floor(Date.now() / HOUR);
  const visitor = createHash("sha256").update(`${process.env.FIREBASE_PRIVATE_KEY ?? ""}|${address}|${hour}`).digest("hex").slice(0, 32);
  const own = db.collection("rateLimits").doc(`${hour}-${visitor}`);
  const all = db.collection("rateLimits").doc(`${hour}-all`);
  return db.runTransaction(async (t) => {
    const [a, b] = await t.getAll(own, all);
    if ((a?.get("count") ?? 0) >= PER_VISITOR || (b?.get("count") ?? 0) >= PER_SITE) return false;
    const next = { count: FieldValue.increment(1), expiresAt: Timestamp.fromMillis((hour + 2) * HOUR) };
    t.set(own, next, { merge: true });
    t.set(all, next, { merge: true });
    return true;
  });
}

type Outcome = { status: "saved" | "already-saved"; reference: string } | { status: "too-many" };

/**
 * Saves an enquiry once. `id` comes from the browser and stays the same when it
 * tries again after a lost connection, so a repeat never makes a second enquiry.
 */
export async function saveEnquiry(id: string, enquiry: Enquiry, files: Buffer[], address: string): Promise<Outcome> {
  const doc = database().collection("enquiries").doc(id);
  const earlier = await doc.get();
  if (earlier.exists) return { status: "already-saved", reference: earlier.get("reference") };
  if (!(await withinLimits(address))) return { status: "too-many" };

  const stored = await storePictures(files, id);
  const reference = newReference();
  try {
    await doc.create({
      ...enquiry,
      /** Which privacy policy was shown when consent was given. */
      consent: { ...enquiry.consent, policy: privacy.effectiveFrom ?? "draft" },
      reference,
      status: "new",
      source: "website",
      /** Filled in when customer accounts arrive. */
      customerUid: null,
      pictures: stored,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    // Two copies of the same request can race: keep the one that won. The
    // pictures are left alone unless we know that nothing was saved.
    const saved = await doc.get();
    if (saved.exists) return { status: "already-saved", reference: saved.get("reference") };
    await removePictures(stored);
    throw error;
  }
  return { status: "saved", reference };
}
