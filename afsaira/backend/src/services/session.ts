import { FieldValue } from "firebase-admin/firestore";
import { policyDates } from "@/shared/policy-dates";
import type { Address } from "@/shared/orders/schema";
import { dropCookie, once, readCookie, setCookie } from "../http/context";
import { queue } from "./messages/queue";
import { accountsAreOpen, database, users } from "./services";

/**
 * Passwords are kept and checked by Firebase Authentication, never by us. After
 * signing in, the browser holds a cookie that page scripts cannot read.
 */
const COOKIE = "afsaira-session";
const WEEK = 7 * 24 * 3600;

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

/** Turns the proof that Firebase gave for a password into our own cookie. */
export async function startSession(idToken: string) {
  setCookie(COOKIE, await users().createSessionCookie(idToken, { expiresIn: WEEK * 1000 }), { maxAge: WEEK });
}
export const endSession = () => dropCookie(COOKIE);

/** The customer's own record, made once. Nobody's record is ever overwritten here. */
export async function openCustomer(uid: string, details: { name: string; phone: string | null; agreed: boolean }) {
  const doc = database().collection("customers").doc(uid);
  await database().runTransaction(async (t) => {
    if ((await t.get(doc)).exists) return;
    t.create(doc, {
      name: details.name, phone: details.phone, address: null,
      consent: { privacy: details.agreed, policy: policyDates.privacy ?? "draft" },
      createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    queue(t, "staff-customer", { kind: "customer", id: uid, reference: null, garment: "", uid: null, email: null, whatsapp: false });
  });
}

/**
 * The signed-in customer, or null. Checked with Firebase on every request, so a
 * blocked account or a changed password ends the session at once.
 */
export const getCustomer = once(async (): Promise<Customer | null> => {
  if (!accountsAreOpen()) return null;
  const cookie = readCookie(COOKIE);
  if (!cookie) return null;
  let uid: string;
  let signedInAt: number;
  try {
    const session = await users().verifySessionCookie(cookie);
    uid = session.uid;
    signedInAt = session.auth_time * 1000;
  } catch (error) {
    // An old or false cookie is ordinary. A service that does not answer is not the visitor's fault.
    if (String((error as { code?: string }).code).startsWith("auth/") && (error as { code?: string }).code !== "auth/internal-error") return null;
    throw error;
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
