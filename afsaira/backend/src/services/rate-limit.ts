import { createHash } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { database } from "./services";

const HOUR = 3_600_000;

let hour = 0;
const looks = new Map<string, number>();
/**
 * For requests that only read, such as prices or free times. Counted in this
 * program's memory: a count in the database makes visitors who look at the same
 * moment wait for each other for seconds, and uses up its daily writes.
 */
export function withinLooks(kind: string, who: string, perVisitor: number) {
  const now = Math.floor(Date.now() / HOUR);
  if (now !== hour) {
    hour = now;
    looks.clear();
  }
  const key = `${kind}|${who}`;
  const count = (looks.get(key) ?? 0) + 1;
  looks.set(key, count);
  return count <= perVisitor;
}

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
