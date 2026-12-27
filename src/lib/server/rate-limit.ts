import "server-only";
import { createHash } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { database } from "./services";

const HOUR = 3_600_000;

/**
 * Counts attempts for this hour (or for `hours`), per visitor and for the whole site. The
 * visitor's address is stored only as a scrambled code, and expires.
 */
export async function withinLimits(kind: string, who: string, perVisitor: number, perSite: number, hours = 1) {
  const db = database();
  const period = Math.floor(Date.now() / (hours * HOUR));
  const name = `${period}-${hours === 1 ? "" : `${hours}h-`}${kind}`;
  const visitor = createHash("sha256").update(`${process.env.FIREBASE_PRIVATE_KEY ?? ""}|${kind}|${who}|${period}`).digest("hex").slice(0, 32);
  const own = db.collection("rateLimits").doc(`${name}-${visitor}`);
  const all = db.collection("rateLimits").doc(`${name}-all`);
  return db.runTransaction(async (t) => {
    const [a, b] = await t.getAll(own, all);
    if ((a?.get("count") ?? 0) >= perVisitor || (b?.get("count") ?? 0) >= perSite) return false;
    const next = { count: FieldValue.increment(1), expiresAt: Timestamp.fromMillis((period + 1) * hours * HOUR + HOUR) };
    t.set(own, next, { merge: true });
    t.set(all, next, { merge: true });
    return true;
  });
}
