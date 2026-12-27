import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import type { ActionData } from "@/lib/admin/shapes";
import { razorpay as theirSide, record as note } from "./activity";
import type { Staff } from "./admin/staff";
import { aboutOrder, queue } from "./messages/queue";
import { formatRupees } from "./orders";
import { inIndia, rupees, settle } from "./payments";
import { readPayment, readRefund, refundsFor, type RazorpayRefund } from "./razorpay";
import type { RefundNews } from "./receipts";
import { logFailure } from "./request";
import { database, razorpayMode } from "./services";

/**
 * Refunds of online payments. They are made in the Razorpay dashboard, never
 * here; the website writes down what became of each one. Money counts as given
 * back only once Razorpay says that the refund was processed.
 */
const payments = () => database().collection("payments");
const HOUR = 3_600_000;

/** Acts on news about one refund. The latest facts are asked for, because news can be late or out of order. Safe to repeat. */
export async function hearOfRefund(id: string) {
  await noteRefund(await readRefund(id));
}

async function noteRefund(refund: RazorpayRefund) {
  const payment = await readPayment(refund.payment_id);
  // Money that was never collected goes back by itself and was never counted here
  if (refund.currency !== "INR" || !payment.captured || (await settle(payment)) !== "received") return;
  const amount = rupees(refund.amount);
  const test = razorpayMode() === "test";
  await database().runTransaction(async (t) => {
    const ref = payments().doc(refund.id);
    const [done, original] = await t.getAll(ref, payments().doc(payment.id));
    if (done?.exists || !original?.exists) return;
    const doc = await t.get(database().collection("orders").doc(original.get("order") as string));
    if (!doc.exists) return;
    const known = (original.get("refunds") as Record<string, RefundNews> | undefined) ?? {};
    const before = known[refund.id]?.state;
    const reference = doc.get("reference") as string;
    const now = Timestamp.now();

    if (refund.status === "processed") {
      const receipts = ((doc.get("receipts") as number | undefined) ?? 0) + 1;
      t.create(ref, {
        order: doc.id, reference, name: doc.get("contact.name"), kind: "refund", amount, method: "online", paidOn: inIndia(refund.created_at),
        note: test ? "Test refund. No real money moved." : null, test, by: "Razorpay", byUid: null, voided: null, refundOf: payment.id, receipt: `${reference}-${receipts}`, createdAt: now,
      });
      t.update(doc.ref, { paid: Math.max(0, rupees(((doc.get("paid") as number) - amount) * 100)), receipts, updatedAt: now });
      note(t, theirSide, `Refunded ${formatRupees(amount)} for ${reference}${test ? " (test refund)" : ""}`, doc.id);
      queue(t, "refund-made", aboutOrder(doc), { amount: formatRupees(amount), test });
    } else if (refund.status === before) {
      if (before === "pending") t.update(original.ref, { refundCheckAt: Timestamp.fromMillis(Date.now() + 6 * HOUR) });
      return;
    } else if (refund.status === "failed") {
      note(t, theirSide, `A refund of ${formatRupees(amount)} for ${reference} did not go through`, doc.id);
      queue(t, "staff-refund", aboutOrder(doc), { amount: formatRupees(amount), test });
    } else {
      note(t, theirSide, `Started a refund of ${formatRupees(amount)} for ${reference}`, doc.id);
    }
    const refunds = { ...known, [refund.id]: { amount, state: refund.status, on: inIndia(refund.created_at) } satisfies RefundNews };
    const waiting = Object.values(refunds).some((one) => one.state === "pending");
    t.update(original.ref, { refunds, refundCheckAt: waiting ? Timestamp.fromMillis(Date.now() + 6 * HOUR) : FieldValue.delete() });
  });
}

/** Asks again about refunds that were still on their way. Run by the scheduled job. */
export async function checkRefunds() {
  if (razorpayMode() === "off") return 0;
  const found = await payments().where("refundCheckAt", "<=", Timestamp.now()).orderBy("refundCheckAt").limit(25).get();
  for (const doc of found.docs) {
    try {
      for (const refund of await refundsFor(doc.id)) await noteRefund(refund);
    } catch (error) {
      logFailure("Refund not checked", error);
      await doc.ref.update({ refundCheckAt: Timestamp.fromMillis(Date.now() + HOUR) });
    }
  }
  return found.size;
}

/** For staff: looks up one online payment's refunds now, for when Razorpay's news did not arrive. */
export async function checkPayment(_staff: Staff, { payment }: ActionData<"payment.check">) {
  const doc = await payments().doc(payment).get();
  if (!doc.exists) return "not-found";
  if (doc.get("method") !== "online" || doc.get("kind") !== "received") return "changed";
  if (razorpayMode() === "off") return "payments-off";
  for (const refund of await refundsFor(payment)) await noteRefund(refund);
  return "saved";
}
