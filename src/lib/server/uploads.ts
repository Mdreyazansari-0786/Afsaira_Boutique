import "server-only";
import { Timestamp, type DocumentReference, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import { privacy } from "@/content/policies";
import { pictureLimits } from "@/lib/enquiry/options";
import { removePrivatePicture, storePrivatePicture, type StoredPicture } from "./pictures";
import { database } from "./services";

/**
 * Pictures a customer has added to the form but not sent yet. The id is made in
 * their browser and cannot be guessed, so holding it is what allows them to use
 * or remove the picture. One that is never sent is deleted after a day.
 */
const uploads = () => database().collection("uploads");
type Upload = StoredPicture & { usedBy: string | null; removing: boolean };

/** True once the picture is stored AND written down. Safe to repeat with the same id. */
export async function keepUpload(id: string, bytes: Buffer): Promise<"kept" | "used"> {
  const ref = uploads().doc(id);
  const earlier = await ref.get();
  if (earlier.exists) return earlier.get("usedBy") || earlier.get("removing") ? "used" : "kept";
  const stored = await storePrivatePicture(bytes, id);
  try {
    await ref.create({
      ...stored,
      usedBy: null,
      removing: false,
      /** The customer agreed before the picture left their device. */
      consent: { given: true, policy: privacy.effectiveFrom ?? "draft" },
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromMillis(Date.now() + pictureLimits.keepHours * 3_600_000),
    });
  } catch (error) {
    // The same picture may have been sent twice at once: then the other one was kept
    if ((await ref.get()).exists) return "kept";
    await removePrivatePicture(stored.publicId).catch(() => {});
    throw error;
  }
  return "kept";
}

/** Deletes a picture that no enquiry uses. If storage fails, the next clean-up tries again. */
async function discard(ref: DocumentReference) {
  const publicId = await database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    if (!doc.exists || doc.get("usedBy")) return null;
    t.update(ref, { removing: true, expiresAt: Timestamp.now() });
    return doc.get("publicId") as string;
  });
  if (!publicId) return false;
  await removePrivatePicture(publicId);
  await ref.delete();
  return true;
}
export const removeUpload = (id: string) => discard(uploads().doc(id));

/** Deletes pictures whose enquiry was never sent. Returns how many. */
export async function clearOldUploads(limit = 50) {
  const old = await uploads().where("expiresAt", "<", Timestamp.now()).limit(limit).get();
  const results = await Promise.allSettled(old.docs.map((doc) => discard(doc.ref)));
  const failed = results.find((r) => r.status === "rejected");
  if (failed) throw failed.reason;
  return results.filter((r) => r.status === "fulfilled" && r.value).length;
}

export const uploadRefs = (ids: string[]) => ids.map((id) => uploads().doc(id));

/** The ids that cannot be used: deleted, or already part of another enquiry. */
export const missingUploads = (docs: DocumentSnapshot[]) =>
  docs.filter((doc) => !doc.exists || doc.get("usedBy") || doc.get("removing")).map((doc) => doc.id);

/** Makes the pictures part of an enquiry, in the same step that saves it. */
export function claimUploads(t: Transaction, docs: DocumentSnapshot[], enquiryId: string): StoredPicture[] {
  return docs.map((doc) => {
    t.update(doc.ref, { usedBy: enquiryId, expiresAt: null });
    const { publicId, width, height, bytes, format } = doc.data() as Upload;
    return { publicId, width, height, bytes, format };
  });
}
