import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Area } from "@/shared/admin/areas";
import type { Customer, Staff } from "./contract";
import { ask, Unanswered } from "./server";

/** Who is signed in. The server reads this from its own session cookie on every visit; the browser cannot say it. */

type Me = { customer: Customer; staffState: "staff" | "not-staff" | "signed-out"; staff: Staff | null };
const readMe = cache(async (): Promise<Me | null> => {
  try {
    return await ask<Me>("/auth/me");
  } catch (error) {
    // Nobody is signed in, or accounts are not open at all
    if (error instanceof Unanswered && (error.status === 401 || error.code === "closed")) return null;
    throw error;
  }
});
export const getCustomer = async () => (await readMe())?.customer ?? null;
/** "signed-out" also stands for staff whose sign-in is older than a day: they enter their password again. */
export const identify = async () => {
  const me = await readMe();
  return { state: me?.staffState ?? "signed-out", staff: me?.staff ?? null } as const;
};

/** For pages: sends anyone who is not signed in to the sign-in page, and back afterwards. */
export async function requireCustomer(path: string) {
  const customer = await getCustomer();
  if (!customer) redirect(`/login?next=${encodeURIComponent(path)}`);
  return customer;
}

export type Need = Area | readonly Area[] | "owner";
export const may = (staff: Pick<Staff, "role" | "areas">, need?: Need) =>
  staff.role === "owner" || !need || (need !== "owner" && [need].flat().some((area) => staff.areas.includes(area as Area)));

/**
 * For admin pages: without a sign-in to the admin sign-in page, and without access
 * to a page that says so. The server checks every request again by itself.
 */
export async function requireStaff(path: string, need?: Need) {
  const { state, staff } = await identify();
  if (state === "signed-out") redirect(`/admin/login?next=${encodeURIComponent(path)}`);
  if (!staff || !may(staff, need)) redirect("/admin/access-denied");
  return staff;
}
