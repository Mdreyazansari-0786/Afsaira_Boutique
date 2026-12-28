import "server-only";
import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";
import { orderState, paymentMethods } from "@/lib/orders/stages";
import type { Customer } from "./session";
import { database } from "./services";

/**
 * How recorded payments are read back: as a list on an order, and as a receipt.
 * A receipt only repeats what a record holds. Card, bank and UPI details are in
 * no record, because they never reach us.
 */

/** How somebody paid online, as Razorpay names it. Never which card or account. */
export const onlineWays = { upi: "UPI", card: "Card", netbanking: "Net banking", wallet: "Wallet", emi: "Instalments", paylater: "Pay later" } as const;
type OnlineWay = keyof typeof onlineWays;
export const onlineWay = (way: unknown): OnlineWay | null => (typeof way === "string" && Object.hasOwn(onlineWays, way) ? (way as OnlineWay) : null);

export const refundStates = { pending: "On its way", processed: "Made", failed: "Did not go through" } as const;
export type RefundState = keyof typeof refundStates;
/** A refund as Razorpay last described it. Only a processed one has changed what an order counts as paid. */
export type RefundNews = { amount: number; state: RefundState; on: string };

/** What a new payment needs for its receipt. Goes with a change of `receipts` on the order in the same transaction, so a number is never given twice. */
export function numbered(order: DocumentSnapshot) {
  const receipt = `${order.get("reference")}-${((order.get("receipts") as number | undefined) ?? 0) + 1}`;
  // Pieces from the shop are paid in one go
  const part = order.get("kind") === "shop" ? null : orderState(order.get("stage")) === "awaiting-advance" ? "advance" : "balance";
  return { onPayment: { receipt, part }, onOrder: { receipts: FieldValue.increment(1) } };
}

export function readMoney(doc: DocumentSnapshot) {
  const online = doc.get("method") === "online";
  const way = onlineWay(doc.get("way"));
  const kind = doc.get("kind") as "received" | "refund";
  const refunds = Object.entries((doc.get("refunds") as Record<string, RefundNews> | undefined) ?? {}).map(([id, news]) => ({ id, ...news }));
  const note = doc.get("note") as string | null | undefined;
  return {
    id: doc.id,
    kind,
    amount: doc.get("amount") as number,
    paidOn: doc.get("paidOn") as string,
    online,
    /** For customers: how, in their words. */
    how: online ? `Online${way ? `, ${onlineWays[way]}` : ""}` : (paymentMethods[doc.get("method") as keyof typeof paymentMethods] ?? "Other"),
    /** Older records have no number, so their own id stands in for it. */
    receipt: (doc.get("receipt") as string | undefined) ?? `${doc.get("reference")}-${doc.id.slice(-6).toUpperCase()}`,
    part: kind === "refund" ? null : ((doc.get("part") as "advance" | "balance" | undefined) ?? null),
    test: doc.get("test") === true || Boolean(online && note?.startsWith("Test ")),
    voided: Boolean(doc.get("voided")),
    refundOf: (doc.get("refundOf") as string | undefined) ?? null,
    refunds: refunds.sort((a, b) => a.on.localeCompare(b.on)),
  };
}
export type Money = ReturnType<typeof readMoney>;

/** An order's payments as its customer sees them: without mistakes that were crossed out, staff notes or names. */
export async function moneyFor(order: string) {
  const found = await database().collection("payments").where("order", "==", order).limit(200).get();
  return found.docs.map(readMoney).filter((p) => !p.voided).sort((a, b) => a.paidOn.localeCompare(b.paidOn) || a.receipt.localeCompare(b.receipt, "en", { numeric: true }));
}

/** One receipt. Without a customer it is for staff, whose page has checked what they may see. */
export async function getReceipt(orderId: string, paymentId: string, customer: Customer | null) {
  if (![orderId, paymentId].every((id) => /^[\w-]{1,64}$/.test(id))) return null;
  const db = database();
  const [payment, order] = await db.getAll(db.collection("payments").doc(paymentId), db.collection("orders").doc(orderId));
  if (!payment?.exists || !order?.exists || payment.get("order") !== orderId) return null;
  const money = readMoney(payment);
  if (customer && (order.get("customerUid") !== customer.uid || money.voided)) return null;
  const of = money.refundOf ? await db.collection("payments").doc(money.refundOf).get() : null;
  return {
    ...money,
    reference: order.get("reference") as string,
    name: order.get("contact.name") as string,
    total: order.get("total") as number,
    /** The payment that a refund belongs to. */
    of: of?.exists ? readMoney(of).receipt : null,
    /** Razorpay's own number, which their support and the customer's bank can look up. */
    trace: money.online ? payment.id : null,
  };
}
export type Receipt = NonNullable<Awaited<ReturnType<typeof getReceipt>>>;
