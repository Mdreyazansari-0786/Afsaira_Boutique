import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { logFailure } from "./request";
import { database } from "./services";

/**
 * Records kept only for a while. Firestore can delete them by itself, but only
 * on a paid plan, so we do it: with the scheduled job, and after an enquiry or a
 * sign-in. Uploads are not in this list, because their picture has to go first.
 */
const shortLived = ["rateLimits", "messages", "uploadPermits", "enquiryKeys", "webhookEvents", "slots"];

/** Deletes up to `limit` expired records of each kind. Returns how many. */
export async function clearExpired(limit = 200) {
  const found = await Promise.all(shortLived.map((name) => database().collection(name).where("expiresAt", "<", Timestamp.now()).limit(limit).get()));
  const results = await Promise.allSettled(
    // Only if nobody has renewed it since we looked
    found.flatMap(({ docs }) => docs.map((doc) => doc.ref.delete({ lastUpdateTime: doc.updateTime }))),
  );
  const failed = results.find((r) => r.status === "rejected" && !renewedOrGone(r.reason));
  if (failed?.status === "rejected") throw failed.reason;
  return results.filter((r) => r.status === "fulfilled").length;
}

const renewedOrGone = (error: { code?: number }) => error.code === 9 || error.code === 5;

/** For after a reply. A few at a time, so that nobody waits. */
export const clearSomeExpired = () => clearExpired(10).then(() => {}, (error: unknown) => logFailure("Expired records not deleted", error));
