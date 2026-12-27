import "server-only";
import { Timestamp, type DocumentReference, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import { privacy } from "@/content/policies";
import { pictureLimits } from "@/lib/enquiry/options";
import { removePrivatePicture, storePrivatePicture, type StoredPicture } from "./pictures";
import { database } from "./services";

/**
 * Pictures a customer has added to the form but not sent yet. Each belongs to
 * the permit of the browser that uploaded it (see upload-permit.ts), and only
 * that browser may use or remove it. One that is never sent is deleted after a day.
 */
const uploads = () => database().collection("uploads");
type Upload = StoredPicture & { usedBy: string | null; removing: boolean; permit: string; createdAt: Timestamp };

const isFree = (doc: DocumentSnapshot, permit: string | null) =>
  doc.exists && permit !== null && doc.get("permit") === permit && !doc.get("usedBy") && !doc.get("removing");

/** True once the picture is stored AND written down. Safe to repeat with the same id. */
export async function keepUpload(id: string, bytes: Buffer, permit: string): Promise<"kept" | "used"> {
  const ref = uploads().doc(id);
  const earlier = await ref.get();
  if (earlier.exists) return isFree(earlier, permit) ? "kept" : "used";
  const stored = await storePrivatePicture(bytes, id);
  try {
    await ref.create({
      ...stored,
      permit,
      usedBy: null,
      removing: false,
      /** The customer agreed before the picture left their device. */
      consent: { given: true, policy: privacy.effectiveFrom ?? "draft" },
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromMillis(Date.now() + pictureLimits.keepHours * 3_600_000),
    });
  } catch (error) {
    // The same picture may have been sent twice at once: then the other one was kept
    const kept = await ref.get();
    if (kept.exists) return isFree(kept, permit) ? "kept" : "used";
    await removePrivatePicture(stored.publicId).catch(() => {});
    throw error;
  }
  return "kept";
}

/** Deletes a picture that no enquiry uses. If storage fails, the next clean-up tries again. */
async function discard(ref: DocumentReference, permit?: string) {
  const publicId = await database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    if (!doc.exists || doc.get("usedBy") || (permit !== undefined && doc.get("permit") !== permit)) return null;
    t.update(ref, { removing: true, expiresAt: Timestamp.now() });
    return doc.get("publicId") as string;
  });
  if (!publicId) return false;
  await removePrivatePicture(publicId);
  await ref.delete();
  return true;
}
export const removeUpload = (id: string, permit: string) => discard(uploads().doc(id), permit);

/** Deletes pictures whose enquiry was never sent. Returns how many. */
export async function clearOldUploads(limit = 50) {
  const old = await uploads().where("expiresAt", "<", Timestamp.now()).limit(limit).get();
  const results = await Promise.allSettled(old.docs.map((doc) => discard(doc.ref)));
  const failed = results.find((r) => r.status === "rejected");
  if (failed) throw failed.reason;
  return results.filter((r) => r.status === "fulfilled" && r.value).length;
}

export const uploadRefs = (ids: string[]) => ids.map((id) => uploads().doc(id));

/** The ids that cannot be used: deleted, part of another enquiry, or uploaded by someone else. */
export const missingUploads = (docs: DocumentSnapshot[], permit: string | null) =>
  docs.filter((doc) => !isFree(doc, permit)).map((doc) => doc.id);

/** Makes the pictures part of an enquiry, in the same step that saves it. */
export function claimUploads(t: Transaction, docs: DocumentSnapshot[], enquiryId: string): (StoredPicture & { uploadedAt: Timestamp })[] {
  return docs.map((doc) => {
    t.update(doc.ref, { usedBy: enquiryId, expiresAt: null });
    const { publicId, width, height, bytes, format, createdAt } = doc.data() as Upload;
    // What an enquiry keeps about each picture. The picture itself stays in private storage
    return { publicId, width, height, bytes, format, uploadedAt: createdAt };
  });
}
