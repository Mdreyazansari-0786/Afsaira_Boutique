import "server-only";
import { Timestamp, type Transaction } from "firebase-admin/firestore";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { areaIds, type Area } from "@/lib/admin/areas";
import type { ActionData } from "@/lib/admin/shapes";
import { when } from "../orders";
import { database, users } from "../services";
import { getCustomer } from "../session";

/**
 * Who works here, kept in staff/{uid}. Read on every request, so taking someone
 * off the list shuts them out at once. Only the server can write it.
 */
export type Staff = { uid: string; name: string; email: string; role: "owner" | "staff"; areas: Area[] };
export type Need = Area | readonly Area[] | "owner" | undefined;

/** Staff enter their password again after this long. */
const WORKDAY = 12 * 3600 * 1000;

const readAreas = (value: unknown) => areaIds.filter((area) => Array.isArray(value) && value.includes(area));
const collection = () => database().collection("staff");

type Identity = { state: "signed-out" | "not-staff"; staff: null } | { state: "staff"; staff: Staff };

export const identify = cache(async (): Promise<Identity> => {
  const customer = await getCustomer();
  if (!customer) return { state: "signed-out", staff: null };
  const doc = await collection().doc(customer.uid).get();
  const role = doc.get("role") as unknown;
  if ((role !== "owner" && role !== "staff") || !customer.emailVerified) return { state: "not-staff", staff: null };
  if (Date.now() - customer.signedInAt > WORKDAY) return { state: "signed-out", staff: null };
  return {
    state: "staff",
    staff: { uid: customer.uid, name: customer.name || customer.email, email: customer.email, role, areas: readAreas(doc.get("areas")) },
  };
});

export function may(staff: Staff, need: Need) {
  if (staff.role === "owner" || need === undefined) return true;
  if (need === "owner") return false;
  return (typeof need === "string" ? [need] : need).some((area) => staff.areas.includes(area));
}

/** For pages. Everyone who may not see the page gets "Page not found", not a hint that it exists. */
export async function requireStaff(path: string, need?: Need) {
  const { state, staff } = await identify();
  if (state === "signed-out") redirect(`/login?next=${encodeURIComponent(path)}`);
  if (!staff || !may(staff, need)) notFound();
  return staff;
}

/** Notes who changed what, in the same step as the change itself. */
export function record(t: Transaction, staff: Staff, text: string) {
  t.create(database().collection("activity").doc(), { at: Timestamp.now(), uid: staff.uid, name: staff.name, text });
}

export async function listStaff() {
  const found = await collection().get();
  return found.docs
    .map((doc) => ({
      uid: doc.id,
      name: (doc.get("name") as string | undefined) ?? "",
      email: (doc.get("email") as string | undefined) ?? "",
      role: doc.get("role") as "owner" | "staff",
      areas: readAreas(doc.get("areas")),
    }))
    .sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name));
}

export async function listActivity() {
  const found = await database().collection("activity").orderBy("at", "desc").limit(60).get();
  return found.docs.map((doc) => ({ id: doc.id, at: when(doc.get("at")), name: doc.get("name") as string, text: doc.get("text") as string }));
}

/** Gives an existing, confirmed account access, or changes what it may do. No passwords are handled here. */
export async function addStaff(staff: Staff, { email, role, areas }: ActionData<"staff.add">) {
  const user = await users().getUserByEmail(email).catch((error: { code?: string }) => {
    if (error.code === "auth/user-not-found") return null;
    throw error;
  });
  if (!user?.emailVerified || user.disabled) return "no-account";
  if (user.uid === staff.uid) return "yourself";
  const profile = await database().collection("customers").doc(user.uid).get();
  const name = (profile.get("name") as string | undefined) || email;
  await database().runTransaction(async (t) => {
    t.set(collection().doc(user.uid), { name, email, role, areas: role === "owner" ? [] : areas, addedBy: staff.uid, updatedAt: Timestamp.now() });
    record(t, staff, `Gave ${name} access as ${role}${role === "staff" ? `: ${areas.join(", ")}` : ""}`);
  });
  return "saved";
}

export async function removeStaff(staff: Staff, { uid }: ActionData<"staff.remove">) {
  // Nobody can remove themselves, so there is always an owner left
  if (uid === staff.uid) return "yourself";
  return database().runTransaction(async (t) => {
    const doc = await t.get(collection().doc(uid));
    if (!doc.exists) return "not-found";
    t.delete(doc.ref);
    record(t, staff, `Took away access from ${(doc.get("name") as string | undefined) || "a member of staff"}`);
    return "saved";
  });
}
