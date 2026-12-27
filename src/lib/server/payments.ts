import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { site } from "@/config/site";
import { orderState } from "@/lib/orders/stages";
import { razorpay as theirSide, record as note } from "./activity";
import { aboutOrder, queue } from "./messages/queue";
import { dueNow, formatDay, formatRupees, moveTo } from "./orders";
import { capture, createRazorpayOrder, paymentsFor, readPayment, type RazorpayPayment, type RazorpayRefund } from "./razorpay";
import { logFailure } from "./request";
import { database, razorpay, razorpayMode } from "./services";
import type { Customer } from "./session";

/**
 * Online payments. Three rules hold everywhere below:
 * the amount always comes from the order, never from the browser;
 * money counts only once Razorpay itself says that it was captured;
 * and each Razorpay payment is recorded once, however often we hear about it.
 */
const orders = () => database().collection("orders");
const payments = () => database().collection("payments");
/** One record for each Razorpay order, to find our order again when a payment arrives. */
const checkouts = () => database().collection("checkouts");

const MINUTE = 60_000;
const inIndia = (seconds: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(seconds * 1000));
const rupees = (paise: number) => Math.round(paise) / 100;

export type PaymentState = "received" | "checking" | "open" | "not-ours";

/** Acts on what Razorpay says about one payment. Safe to repeat. */
export async function settle(seen: RazorpayPayment): Promise<PaymentState> {
  let payment = seen;
  if (!payment.order_id || payment.currency !== "INR") return "not-ours";
  const checkout = await checkouts().doc(payment.order_id).get();
  if (!checkout.exists) return "not-ours";
  if (payment.status === "authorized") {
    if ((await payments().doc(payment.id).get()).exists) return "received";
    // The bank has agreed. Razorpay normally collects by itself; this covers an account set to do it by hand.
    const due = dueNow(await orders().doc(checkout.get("order") as string).get());
    if (!due || due.amount * 100 < payment.amount) return "open"; // No longer wanted: left alone, Razorpay gives it back
    payment = await capture(payment).catch(() => readPayment(payment.id));
    if (payment.status === "authorized") return "checking";
  }
  if (!payment.captured) return "open";
  return record(payment, checkout.get("order") as string);
}

async function record(payment: RazorpayPayment, orderId: string): Promise<PaymentState> {
  const amount = rupees(payment.amount);
  const test = razorpayMode() === "test";
  return database().runTransaction(async (t) => {
    const ref = payments().doc(payment.id);
    const [doc, earlier] = await t.getAll(orders().doc(orderId), ref);
    if (earlier?.exists) return "received";
    if (!doc?.exists) return "not-ours";
    const stage = orderState(doc.get("stage"));
    const after = rupees((((doc.get("paid") as number | undefined) ?? 0) + amount) * 100);
    const starts = stage === "awaiting-advance" && after >= (doc.get("advance") as number);
    const total = doc.get("total") as number;
    // Money that has arrived is always written down, even when it was not expected
    const odd = stage === "cancelled" ? "This order is cancelled, so the money has to go back." : after > total ? `This is ${formatRupees(after - total)} more than the total.` : null;
    const now = Timestamp.now();
    t.create(ref, {
      order: orderId, reference: doc.get("reference"), name: doc.get("contact.name"), kind: "received", amount, method: "online", paidOn: inIndia(payment.created_at),
      note: test ? "Test payment. No real money moved." : odd, by: "Razorpay", byUid: null, voided: null, razorpayOrder: payment.order_id, createdAt: now,
    });
    t.set(checkouts().doc(payment.order_id as string), { paidBy: payment.id, checkAt: FieldValue.delete() }, { merge: true });
    t.update(doc.ref, {
      paid: after, updatedAt: now, ...(starts && moveTo(doc, "confirmed")),
      ...(doc.get("checkout.id") === payment.order_id && { checkout: FieldValue.delete() }),
    });
    const words = { amount: formatRupees(amount), left: after < total ? formatRupees(total - after) : null, date: formatDay(doc.get("expectedBy") as string) };
    note(t, theirSide, `Received ${formatRupees(amount)} for ${doc.get("reference")}${test ? " (test payment)" : ""}`, orderId);
    if (stage !== "cancelled") queue(t, starts ? "order-confirmed" : "payment-received", aboutOrder(doc), words);
    queue(t, "staff-payment", aboutOrder(doc), { ...words, problem: odd });
    return "received";
  });
}

/** Writes down a refund made in the Razorpay dashboard, after the payment it belongs to. */
export async function recordRefund(refund: RazorpayRefund, payment: RazorpayPayment) {
  // Money that was never collected goes back by itself and was never counted here
  if (!payment.captured || (await settle(payment)) !== "received") return;
  const amount = rupees(refund.amount);
  await database().runTransaction(async (t) => {
    const ref = payments().doc(refund.id);
    const [earlier, original] = await t.getAll(ref, payments().doc(payment.id));
    if (earlier?.exists || !original?.exists) return;
    const doc = await t.get(orders().doc(original.get("order") as string));
    if (!doc.exists) return;
    t.create(ref, {
      order: doc.id, reference: doc.get("reference"), name: doc.get("contact.name"), kind: "refund", amount, method: "online", paidOn: inIndia(refund.created_at),
      note: razorpayMode() === "test" ? "Test refund. No real money moved." : null, by: "Razorpay", byUid: null, voided: null, refundOf: payment.id, createdAt: Timestamp.now(),
    });
    t.update(doc.ref, { paid: Math.max(0, rupees(((doc.get("paid") as number) - amount) * 100)), updatedAt: Timestamp.now() });
    note(t, theirSide, `Refunded ${formatRupees(amount)} for ${doc.get("reference")}`, doc.id);
    queue(t, "refund-made", aboutOrder(doc), { amount: formatRupees(amount) });
  });
}

/** Asks Razorpay what became of a checkout, for when the browser or a webhook did not tell us. */
export async function lookAt(checkout: string): Promise<PaymentState> {
  let state: PaymentState = "open";
  for (const payment of await paymentsFor(checkout)) {
    const now = await settle(payment);
    if (now === "received") return now;
    if (now === "checking") state = now;
  }
  return state;
}

export type Checkout = {
  key: string; script: string; order: string; amount: number; name: string; description: string; image: string; prefill: { name: string; email: string; contact: string };
};
type Start = { state: "ready"; checkout: Checkout } | { state: "received" | "checking" | "nothing-due" | "changed" | "not-found" };

/**
 * Gets a payment ready. The same Razorpay order is used again until it is paid
 * or the amount changes. Razorpay takes one payment for each order, so two open
 * tabs cannot pay twice.
 */
export async function startPayment(customer: Customer, id: string, seenAmount: number): Promise<Start> {
  const ref = orders().doc(id);
  let doc = await ref.get();
  if (!doc.exists || doc.get("customerUid") !== customer.uid) return { state: "not-found" };
  const earlier = doc.get("checkout") as { id: string; amount: number } | undefined;
  if (earlier) {
    const state = await lookAt(earlier.id);
    if (state === "received" || state === "checking") return { state };
    doc = await ref.get();
  }
  const due = dueNow(doc);
  if (!due) return { state: "nothing-due" };
  // The price on the screen is only compared with the real one, never charged
  if (due.amount !== seenAmount) return { state: "changed" };

  let checkout = earlier?.amount === due.amount ? earlier.id : null;
  if (!checkout) {
    const made = await createRazorpayOrder(due.amount, doc.get("reference") as string);
    checkout = await database().runTransaction(async (t) => {
      const latest = await t.get(ref);
      const other = latest.get("checkout") as { id: string; amount: number } | undefined;
      // Another tab was quicker: use its checkout, so that only one can be paid
      if (other && other.id !== earlier?.id) return other.amount === due.amount ? other.id : null;
      if (dueNow(latest)?.amount !== due.amount) return null;
      t.create(checkouts().doc(made.id), { order: id, uid: customer.uid, amount: due.amount, createdAt: Timestamp.now(), checkAt: Timestamp.fromMillis(Date.now() + 10 * MINUTE) });
      t.update(ref, { checkout: { id: made.id, amount: due.amount } });
      return made.id;
    });
    if (!checkout) return { state: "changed" };
  }
  const { key, script } = razorpay();
  return {
    state: "ready",
    checkout: {
      key, script, order: checkout, amount: due.amount * 100, name: site.name, image: `${site.url}/icon.png`,
      description: `${due.part === "advance" ? "Advance" : "Balance"} for ${doc.get("reference")}`,
      prefill: { name: customer.name, email: customer.email, contact: customer.phone ?? (doc.get("contact.phone") as string) },
    },
  };
}

/** Whether this checkout was started by this customer. */
export async function ownsCheckout(customer: Customer, checkout: string) {
  const doc = await checkouts().doc(checkout).get();
  return doc.exists && doc.get("uid") === customer.uid;
}

/** The checkout still open on a customer's order, if any. */
export async function openCheckout(customer: Customer, id: string) {
  const doc = await orders().doc(id).get();
  return doc.exists && doc.get("customerUid") === customer.uid ? ((doc.get("checkout.id") as string | undefined) ?? null) : null;
}

/** Looks again at checkouts nobody told us about. Run by the scheduled job. */
export async function checkOpenPayments() {
  if (razorpayMode() === "off") return 0;
  const found = await checkouts().where("checkAt", "<=", Timestamp.now()).orderBy("checkAt").limit(25).get();
  let received = 0;
  for (const doc of found.docs) {
    try {
      if ((await lookAt(doc.id)) === "received") {
        received += 1;
        continue;
      }
      const old = Date.now() - (doc.get("createdAt") as Timestamp).toMillis() > 5 * 24 * 60 * MINUTE;
      await doc.ref.update({ checkAt: old ? FieldValue.delete() : Timestamp.fromMillis(Date.now() + 60 * MINUTE) });
    } catch (error) {
      logFailure("Payment not checked", error);
    }
  }
  return received;
}
