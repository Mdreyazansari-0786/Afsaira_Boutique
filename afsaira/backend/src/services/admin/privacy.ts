import { FieldValue, Timestamp, type DocumentReference, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import type { ActionData } from "@/shared/admin/shapes";
import { orderState } from "@/shared/orders/stages";
import { record } from "../activity";
import { removePrivatePicture } from "../pictures";
import { database, users } from "../services";
import type { Staff } from "./staff";

/**
 * For people who ask us to delete their information, as the Privacy Policy
 * promises. Only the owner can do this. Accounts have to be kept by law, so a
 * finished order stays with its prices, payments, name and address. Everything
 * else about it goes. The history notes that it was done, without saying for whom.
 */
const from = (name: string) => database().collection(name);
const publicIds = (enquiry: DocumentSnapshot) => ((enquiry.get("pictures") as { publicId: string }[] | undefined) ?? []).map((p) => p.publicId);
const isOpen = (order: DocumentSnapshot | undefined) => Boolean(order?.exists) && !["delivered", "cancelled"].includes(orderState(order?.get("stage")));

/** Everything that hangs on one enquiry. The same id is used for its order and its appointment. */
async function erase(staff: Staff, id: string, leaving: boolean): Promise<string> {
  const ref = from("enquiries").doc(id);
  const orderRef = from("orders").doc(id);
  const [enquiry, order] = await database().getAll(ref, orderRef);
  if (!enquiry?.exists) return "not-found";
  if (isOpen(order)) return "order-open";

  // The pictures go first: if storage does not answer, the list of them is still here for the next try
  const pictures = publicIds(enquiry);
  await Promise.all(pictures.map(removePrivatePicture));

  return database().runTransaction(async (t) => {
    const [now, nowOrder] = await t.getAll(ref, orderRef);
    if (!now?.exists) return "not-found";
    if (isOpen(nowOrder)) return "order-open";
    if (publicIds(now).some((each) => !pictures.includes(each))) return "changed";
    const about = await Promise.all([
      t.get(from("measurements").where("enquiryId", "==", id)),
      t.get(from("uploads").where("usedBy", "==", id)),
      t.get(from("messages").where("about.id", "==", id)),
      t.get(from("enquiryKeys").where("enquiryId", "==", id)),
      t.get(from("alerts").where("about.id", "==", id)),
    ]);
    const quotations = await t.get(ref.collection("quotations"));
    // The time they had asked for is free again
    const { docs: slots } = await t.get(from("slots").where("holders", "array-contains", id));

    for (const { docs } of about) for (const doc of docs) t.delete(doc.ref);
    slots.forEach((slot) => t.set(slot.ref, { holders: (slot.get("holders") as string[]).filter((h) => h !== id) }, { merge: true }));
    t.delete(from("appointments").doc(id));
    if (nowOrder?.exists) {
      keepForTheBooks(t, now, nowOrder, leaving);
      for (const quotation of quotations.docs) t.update(quotation.ref, { message: null, ...(quotation.get("response") && { "response.note": "" }) });
    } else {
      for (const quotation of quotations.docs) t.delete(quotation.ref);
      t.delete(ref);
    }
    record(t, staff, `Deleted the personal information of ${now.get("reference")} on request`, id);
    return "saved";
  });
}

/** What remains of an enquiry that became an order: who ordered what, and for how much. */
function keepForTheBooks(t: Transaction, enquiry: DocumentSnapshot, order: DocumentSnapshot, leaving: boolean) {
  const gone = FieldValue.delete();
  const both = { erasedAt: Timestamp.now(), ...(leaving && { customerUid: null }) };
  t.update(enquiry.ref, {
    ...both, pictures: [], measured: gone, staffNote: gone, questions: gone, quotationDraft: gone, instructions: null,
    measurement: gone, delivery: gone, visit: gone, "design.notes": "", "design.idea": null, "consent.whatsapp": false,
    ...(enquiry.get("fabric") && { "fabric.note": null }), ...(enquiry.get("occasion") && { "occasion.other": null }),
  });
  const quality = ((order.get("quality") as { note: string | null }[] | undefined) ?? []).map((q) => ({ ...q, note: null }));
  t.update(order.ref, { ...both, staffNote: null, whatsapp: false, quality });
}

export const eraseEnquiry = (staff: Staff, { enquiry }: ActionData<"privacy.erase">) => erase(staff, enquiry, false);

/**
 * Closes an account and deletes what belongs to it. Can be repeated: if it stops
 * half-way, the account is still listed and pressing the button again finishes it.
 */
export async function closeAccount(staff: Staff, { customer: uid }: ActionData<"privacy.close">) {
  if (uid === staff.uid) return "yourself";
  const profile = from("customers").doc(uid);
  const [person, colleague] = await database().getAll(profile, from("staff").doc(uid));
  if (!person?.exists) return "not-found";
  if (colleague?.exists) return "is-staff";
  const theirs = () => from("enquiries").where("customerUid", "==", uid).get();
  const orderOf = (doc: DocumentSnapshot) => from("orders").doc(doc.id);
  const bought = () => from("orders").where("customerUid", "==", uid).get();
  if ((await bought()).docs.some(isOpen)) return "order-open";
  const before = (await theirs()).docs;
  if (before.length && (await database().getAll(...before.map(orderOf))).some(isOpen)) return "order-open";

  // From here on they cannot sign in, so nothing new arrives while we delete
  await users().updateUser(uid, { disabled: true }).catch(ignoreMissing);
  for (const { id } of (await theirs()).docs) {
    const result = await erase(staff, id, true);
    if (result !== "saved" && result !== "not-found") return result;
  }
  const rest = await Promise.all([
    from("measurements").where("customerUid", "==", uid).get(),
    from("appointments").where("customerUid", "==", uid).get(),
    from("messages").where("about.uid", "==", uid).get(),
    from("questions").where("customerUid", "==", uid).get(),
  ]);
  // Orders from the shop stay for the books, without the account and the notes
  for (const order of (await bought()).docs) await order.ref.update({ erasedAt: Timestamp.now(), customerUid: null, note: null, staffNote: null, whatsapp: false });
  await deleteAll(rest.flatMap(({ docs }) => docs.map((doc) => doc.ref)));
  await users().deleteUser(uid).catch(ignoreMissing);
  await database().runTransaction(async (t) => {
    t.delete(profile);
    record(t, staff, "Closed a customer's account on request");
  });
  return "saved";
}

const ignoreMissing = (error: { code?: string }) => {
  if (error.code !== "auth/user-not-found") throw error;
};

async function deleteAll(refs: DocumentReference[]) {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = database().batch();
    for (const ref of refs.slice(i, i + 400)) batch.delete(ref);
    await batch.commit();
  }
}
