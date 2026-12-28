import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { privacy } from "@/content/policies";
import type { Address } from "@/lib/orders/schema";
import { queue } from "./messages/queue";
import { accountsAreOpen, database, users } from "./services";

/**
 * Signing in happens at Firebase, in the browser. The proof it returns is
 * exchanged here for a cookie that page scripts cannot read.
 */
const COOKIE = "afsaira-session";
const WEEK = 7 * 24 * 3600;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

export type Customer = {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  phone: string | null;
  address: Address | null;
  /** Whether they have agreed that we keep their details. */
  agreed: boolean;
  /** When the password was last entered, in milliseconds. */
  signedInAt: number;
};

/** Returns false when the proof is invalid or older than five minutes. */
export async function startSession(idToken: string, name: string | undefined) {
  let uid: string;
  try {
    const token = await users().verifyIdToken(idToken, true);
    if (Date.now() / 1000 - token.auth_time > 300 || !token.email) return false;
    uid = token.uid;
  } catch {
    return false;
  }
  const doc = database().collection("customers").doc(uid);
  await database().runTransaction(async (t) => {
    if ((await t.get(doc)).exists) return;
    t.create(doc, {
      name: name ?? "",
      phone: null,
      address: null,
      consent: { privacy: Boolean(name), policy: privacy.effectiveFrom ?? "draft" },
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    queue(t, "staff-customer", { kind: "customer", id: uid, reference: null, garment: "", uid: null, email: null, whatsapp: false });
  });
  const value = await users().createSessionCookie(idToken, { expiresIn: WEEK * 1000 });
  (await cookies()).set(COOKIE, value, { ...cookieOptions, maxAge: WEEK });
  return true;
}

export async function endSession() {
  (await cookies()).set(COOKIE, "", { ...cookieOptions, maxAge: 0 });
}

/**
 * The signed-in customer, or null. Checked with Firebase on every request, so a
 * blocked account or a changed password ends the session at once.
 */
export const getCustomer = cache(async (): Promise<Customer | null> => {
  if (!accountsAreOpen()) return null;
  const cookie = (await cookies()).get(COOKIE)?.value;
  if (!cookie) return null;
  let uid: string;
  let signedInAt: number;
  try {
    const session = await users().verifySessionCookie(cookie);
    uid = session.uid;
    signedInAt = session.auth_time * 1000;
  } catch {
    return null;
  }
  const [user, doc] = await Promise.all([
    users().getUser(uid).catch((error: { code?: string }) => {
      if (error.code === "auth/user-not-found") return null;
      throw error;
    }),
    database().collection("customers").doc(uid).get(),
  ]);
  if (!user || user.disabled || !user.email) return null;
  if (user.tokensValidAfterTime && signedInAt < Date.parse(user.tokensValidAfterTime)) return null;
  return {
    uid,
    email: user.email,
    emailVerified: user.emailVerified,
    name: doc.get("name") ?? "",
    phone: doc.get("phone") ?? null,
    address: doc.get("address") ?? null,
    agreed: doc.get("consent.privacy") === true,
    signedInAt,
  };
});

/** For pages: sends anyone who is not signed in to the sign-in page, and back afterwards. */
export async function requireCustomer(path: string) {
  const customer = await getCustomer();
  if (!customer) redirect(`/login?next=${encodeURIComponent(path)}`);
  return customer;
}

/** Only our own pages, so a link cannot send someone to another website after signing in. */
export const safeNext = (value: unknown) =>
  typeof value === "string" && /^\/(account|custom-stitching|admin|checkout|bag|shop|product|wishlist)(\/[\w-]+)*$/.test(value) ? value : "/account";
