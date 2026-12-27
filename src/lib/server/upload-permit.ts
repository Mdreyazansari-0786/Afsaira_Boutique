import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import { privacy } from "@/content/policies";
import { pictureLimits } from "@/lib/enquiry/options";
import { database } from "./services";

/**
 * Permission to upload. Given to one browser, only after the customer agrees to
 * how we use pictures, and kept in a cookie that page scripts cannot read. A
 * picture can be removed or sent only by the browser that uploaded it. The
 * database holds a scrambled copy, so nobody can use what is stored there.
 */
const COOKIE = "afsaira-upload";
const HOUR = 3_600_000;
/** Longer than any picture waits, so a permit never ends before its pictures do. */
const HOURS = pictureLimits.keepHours * 2;
const MOST_UPLOADS = 40;

const permits = () => database().collection("uploadPermits");
const scramble = (secret: string) => createHash("sha256").update(secret).digest("hex");

/** The id of this browser's permit, whether or not it is still valid. Null when it has none. */
export async function permitId() {
  const secret = (await cookies()).get(COOKIE)?.value;
  return secret && /^[\w-]{43}$/.test(secret) ? scramble(secret) : null;
}

export async function givePermit() {
  const jar = await cookies();
  const now = Date.now();
  const id = await permitId();
  const until = id ? ((await permits().doc(id).get()).get("expiresAt") as Timestamp | undefined) : undefined;
  const left = until ? until.toMillis() - now : 0;
  if (left > pictureLimits.keepHours * HOUR) return;
  // Renewed under the same secret while it is valid, so pictures added earlier still belong to it
  const secret = (left > 0 && jar.get(COOKIE)?.value) || randomBytes(32).toString("base64url");
  await permits().doc(scramble(secret)).set({
    consent: { given: true, policy: privacy.effectiveFrom ?? "draft", at: Timestamp.fromMillis(now) },
    uploads: 0,
    expiresAt: Timestamp.fromMillis(now + HOURS * HOUR),
  });
  jar.set(COOKIE, secret, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/enquiries", maxAge: HOURS * 3600 });
}

/** Checks the permit and counts one more upload on it. */
export async function spendPermit(): Promise<{ permit: string } | "no-permit" | "too-many"> {
  const id = await permitId();
  if (!id) return "no-permit";
  return database().runTransaction(async (t) => {
    const doc = await t.get(permits().doc(id));
    if (!doc.exists || (doc.get("expiresAt") as Timestamp).toMillis() < Date.now()) return "no-permit";
    if ((doc.get("uploads") as number) >= MOST_UPLOADS) return "too-many";
    t.update(doc.ref, { uploads: FieldValue.increment(1) });
    return { permit: id };
  });
}
