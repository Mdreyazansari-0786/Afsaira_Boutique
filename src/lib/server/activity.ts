import "server-only";
import { Timestamp, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import { readPage } from "./admin/list";
import { database } from "./services";

/**
 * What happened, and who did it. Written in the same step as the change itself,
 * so there is never a change without its line or a line without its change.
 * Lines are added and never edited.
 */
const activity = () => database().collection("activity");

type Who = { uid: string | null; name: string };
/** The customer's name stays out of the history. Their record shows who they are. */
export const theCustomer: Who = { uid: null, name: "Customer" };
export const razorpay: Who = { uid: null, name: "Razorpay" };
export const courier: Who = { uid: null, name: "Shiprocket" };

/** `about` is the id that an enquiry and its order share. */
export function record(t: Transaction, { uid, name }: Who, text: string, about: string | null = null) {
  t.create(activity().doc(), { at: Timestamp.now(), uid, name, text, about });
}

const read = (doc: DocumentSnapshot) => ({
  id: doc.id,
  at: (doc.get("at") as Timestamp).toDate().toISOString(),
  name: doc.get("name") as string,
  text: doc.get("text") as string,
  about: (doc.get("about") as string | null | undefined) ?? null,
});
export type Activity = ReturnType<typeof read>;

export async function listActivity(after?: string) {
  const { docs, more } = await readPage(activity(), activity(), after, "at");
  return { entries: docs.map(read), more };
}

/** Everything noted about some enquiries and their orders, newest first. */
export async function activityAbout(ids: string[]) {
  const groups = Array.from({ length: Math.ceil(ids.length / 30) }, (_, i) => ids.slice(i * 30, i * 30 + 30));
  const found = await Promise.all(groups.map((group) => activity().where("about", "in", group).limit(500).get()));
  return found.flatMap((page) => page.docs.map(read)).sort((a, b) => b.at.localeCompare(a.at));
}
