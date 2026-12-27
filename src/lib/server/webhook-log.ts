import "server-only";
import { createHash } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { database } from "./services";

/**
 * Which news from Razorpay has been dealt with. Razorpay may send the same event
 * several times, with the same number in a header. The number itself is not
 * signed, so it counts only together with a code made from the signed message.
 * Nothing from the message is kept.
 */
const log = () => database().collection("webhookEvents");
/** Razorpay stops repeating an event after a day. */
const KEEP_DAYS = 30;

export function eventLog(number: string | null, raw: string) {
  const body = createHash("sha256").update(raw).digest("hex");
  const ref = log().doc(number && /^\w{1,60}$/.test(number) ? number : body);
  return {
    isDone: async () => (await ref.get()).get("body") === body,
    /** Only after everything has been saved: an event that failed has to come again. */
    done: (event: string) => ref.set({ body, event, at: Timestamp.now(), expiresAt: Timestamp.fromMillis(Date.now() + KEEP_DAYS * 864e5) }),
  };
}

/** When Razorpay last told us something, so that the owner can see that the webhook works. */
export async function lastHeard() {
  const latest = await log().orderBy("at", "desc").limit(1).get();
  return (latest.docs[0]?.get("at") as Timestamp | undefined)?.toDate().toISOString() ?? null;
}
