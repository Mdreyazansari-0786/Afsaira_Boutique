import "server-only";
import { Timestamp, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import type { ActionData } from "@/lib/admin/shapes";
import { garmentLabel } from "@/lib/enquiry/options";
import { indianMobile, todayInIndia } from "@/lib/enquiry/schema";
import type { Address } from "@/lib/orders/schema";
import { isStage, orderState, orderWords, paymentMethods, type OrderState } from "@/lib/orders/stages";
import { aboutOrder, queue } from "../messages/queue";
import { formatDay, formatRupees, garmentName, label, moveTo, orderProgress, when, type Delivery } from "../orders";
import { hasParcel, readParcel } from "../parcels";
import { database } from "../services";
import { answers, measuredBy } from "./enquiries";
import { readPage } from "./list";
import { record, type Staff } from "./staff";

const orders = () => database().collection("orders");
const payments = () => database().collection("payments");

const row = (doc: DocumentSnapshot) => {
  const stage = orderState(doc.get("stage"));
  const expectedBy = doc.get("expectedBy") as string;
  const active = stage !== "delivered" && stage !== "cancelled";
  return {
    id: doc.id,
    reference: doc.get("reference") as string,
    name: doc.get("contact.name") as string,
    garment: garmentName(doc),
    garmentType: doc.get("garment.type") as string,
    city: (doc.get("address.city") as string | undefined) ?? "",
    stage,
    label: orderWords(stage).label,
    expectedBy,
    late: active && stage !== "dispatched" && expectedBy < todayInIndia(),
    total: doc.get("total") as number,
    advance: doc.get("advance") as number,
    paid: (doc.get("paid") as number | undefined) ?? 0,
    delivery: (doc.get("delivery") as Delivery | undefined) ?? null,
    parcel: readParcel(doc),
  };
};
export type OrderRow = ReturnType<typeof row>;

export const orderViews = {
  open: { label: "In progress", stages: ["awaiting-advance", "confirmed", "cutting", "stitching", "finishing", "ready", "dispatched"] },
  delivered: { label: "Delivered", stages: ["delivered"] },
  cancelled: { label: "Cancelled", stages: ["cancelled"] },
} as const satisfies Record<string, { label: string; stages: OrderState[] }>;
export type OrderViewName = keyof typeof orderViews;

export async function listOrders(view: OrderViewName, after?: string) {
  const { docs, more } = await readPage(orders(), orders().where("stage", "in", orderViews[view].stages), after);
  return { rows: docs.map(row), more };
}

export async function searchOrders(typed: string) {
  const phone = indianMobile(typed);
  const code = typed.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^AF/, "");
  const query = phone
    ? orders().where("contact.phone", "==", `+91${phone}`)
    : /^[2-9A-Z]{7}$/.test(code) ? orders().where("reference", "==", `AF-${code}`) : null;
  return query ? (await query.limit(50).get()).docs.map(row) : [];
}

/** Orders at certain stages, the most urgent first. */
export async function ordersAt(stages: OrderState[]) {
  const found = await orders().where("stage", "in", stages).limit(300).get();
  return found.docs.map(row).sort((a, b) => a.expectedBy.localeCompare(b.expectedBy));
}

export async function countOrders() {
  const open = await ordersAt([...orderViews.open.stages]);
  const soon = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + 7 * 864e5));
  const making = open.filter((o) => ["confirmed", "cutting", "stitching", "finishing"].includes(o.stage));
  return {
    advance: open.filter((o) => o.stage === "awaiting-advance").length,
    making: making.length,
    ready: open.filter((o) => o.stage === "ready").length,
    late: open.filter((o) => o.late).length,
    soon: making.filter((o) => o.expectedBy <= soon).slice(0, 5),
    unpaid: open.filter((o) => (o.stage === "ready" || o.stage === "dispatched") && o.paid < o.total).length,
  };
}

const paymentRow = (doc: DocumentSnapshot) => ({
  id: doc.id,
  order: doc.get("order") as string,
  reference: doc.get("reference") as string,
  name: doc.get("name") as string,
  kind: doc.get("kind") as "received" | "refund",
  amount: doc.get("amount") as number,
  method: doc.get("method") === "online" ? "Razorpay" : label(paymentMethods, doc.get("method")),
  /** Written down by Razorpay itself, so nobody can cross it out. */
  online: doc.get("method") === "online",
  paidOn: doc.get("paidOn") as string,
  note: (doc.get("note") as string | null) ?? null,
  by: doc.get("by") as string,
  voided: (doc.get("voided.reason") as string | undefined) ?? null,
});
export type PaymentRow = ReturnType<typeof paymentRow>;

export async function listPayments(after?: string) {
  const { docs, more } = await readPage(payments(), payments(), after);
  return { rows: docs.map(paymentRow), more };
}

/** Payments from a day onwards, for reports and the spreadsheet. */
export async function paymentsSince(day: string, limit: number) {
  const found = await payments().where("paidOn", ">=", day).orderBy("paidOn").limit(limit).get();
  return found.docs.map(paymentRow);
}

export async function getOrderForStaff(id: string) {
  if (!/^[\w-]{1,64}$/.test(id)) return null;
  const [doc, enquiry, paid] = await Promise.all([
    orders().doc(id).get(), database().collection("enquiries").doc(id).get(), payments().where("order", "==", id).limit(200).get(),
  ]);
  if (!doc.exists) return null;
  return {
    ...row(doc),
    ...orderProgress(doc),
    contact: doc.get("contact") as { name: string; phone: string; email: string | null },
    address: doc.get("address") as Address,
    items: doc.get("items") as { label: string; amount: number }[] | undefined,
    note: (doc.get("staffNote") as string | null | undefined) ?? "",
    cancelled: orderState(doc.get("stage")) === "cancelled" ? ((doc.get("cancelled.reason") as string | undefined) ?? null) : null,
    /** What the workroom needs from the enquiry. */
    make: enquiry.exists ? { details: answers(enquiry), measured: measuredBy(enquiry), pictures: ((enquiry.get("pictures") as unknown[] | undefined) ?? []).length } : null,
    createdAt: when(doc.get("createdAt")),
    payments: paid.docs.map(paymentRow).sort((a, b) => b.paidOn.localeCompare(a.paidOn)),
  };
}

const words = (doc: DocumentSnapshot, paid = (doc.get("paid") as number | undefined) ?? 0) => {
  const left = (doc.get("total") as number) - paid;
  return { amount: paid > 0 ? formatRupees(paid) : null, left: left > 0 ? formatRupees(left) : null, date: formatDay(doc.get("expectedBy") as string) };
};

type Work = (doc: DocumentSnapshot, t: Transaction) => string;

/** Reads the order and changes it in one step, so two people cannot overwrite each other. */
const change = (id: string, work: Work) =>
  database().runTransaction(async (t) => {
    const doc = await t.get(orders().doc(id));
    return doc.exists ? work(doc, t) : "not-found";
  });

export const setStage = (staff: Staff, { order, from, to }: ActionData<"order.stage">) =>
  change(order, (doc, t) => {
    const now = orderState(doc.get("stage"));
    if (now === to) return "saved";
    if (now !== from) return "changed";
    if (now === "awaiting-advance") return "advance-first";
    let next: OrderState = to;
    if (now === "cancelled") {
      if (to !== "confirmed") return "changed";
      if (doc.get("paid") < doc.get("advance")) next = "awaiting-advance";
    }
    // Sending needs the delivery details, so here it can only be undoing a wrong "delivered"
    if (to === "dispatched" && now !== "delivered") return "changed";
    // An outfit can only have arrived after it was sent
    if (to === "delivered" && now !== "dispatched") return "changed";
    if (now === "ready" && hasParcel(doc)) return "parcel-first";
    t.update(doc.ref, moveTo(doc, next));
    record(t, staff, `Moved ${doc.get("reference")} to ${orderWords(next).label}`);
    if (next === "ready" || next === "delivered") queue(t, `order-${next}`, aboutOrder(doc), words(doc));
    return "saved";
  });

export const dispatchOrder = (staff: Staff, { order, method, courier, tracking }: ActionData<"order.dispatch">) =>
  change(order, (doc, t) => {
    const now = orderState(doc.get("stage"));
    if (now !== "ready" && now !== "dispatched") return "changed";
    if (now === "ready" && hasParcel(doc)) return "parcel-first";
    t.update(doc.ref, { ...moveTo(doc, "dispatched"), delivery: { method, courier: method === "courier" ? courier : null, tracking } });
    record(t, staff, `${now === "ready" ? "Sent" : "Changed the delivery of"} ${doc.get("reference")}`);
    // Someone who collects the outfit does not need to hear that it is on its way
    if (now === "ready" && method !== "pickup") queue(t, "order-sent", aboutOrder(doc), { courier: method === "courier" ? courier : null, tracking });
    return "saved";
  });

export const setExpectedDate = (staff: Staff, { order, expectedBy }: ActionData<"order.date">) =>
  change(order, (doc, t) => {
    if (doc.get("expectedBy") === expectedBy) return "saved";
    t.update(doc.ref, { expectedBy, updatedAt: Timestamp.now() });
    if (isStage(orderState(doc.get("stage")))) queue(t, "date-changed", aboutOrder(doc), { date: formatDay(expectedBy) });
    record(t, staff, `Changed the date of ${doc.get("reference")} to ${expectedBy}`);
    return "saved";
  });

export const saveOrderNote = (staff: Staff, { order, note }: ActionData<"order.note">) =>
  change(order, (doc, t) => {
    t.update(doc.ref, { staffNote: note });
    record(t, staff, `Changed the staff note on ${doc.get("reference")}`);
    return "saved";
  });

export const cancelOrder = (staff: Staff, { order, reason }: ActionData<"order.cancel">) =>
  change(order, (doc, t) => {
    const now = orderState(doc.get("stage"));
    if (now === "dispatched" || now === "delivered" || now === "cancelled") return "changed";
    if (hasParcel(doc)) return "parcel-first";
    t.update(doc.ref, { ...moveTo(doc, "cancelled"), cancelled: { reason, at: Timestamp.now(), by: staff.name } });
    record(t, staff, `Cancelled ${doc.get("reference")}`);
    queue(t, "order-cancelled", aboutOrder(doc));
    return "saved";
  });

export const waiveAdvance = (staff: Staff, { order }: ActionData<"order.waive">) =>
  change(order, (doc, t) => {
    if (orderState(doc.get("stage")) !== "awaiting-advance") return "changed";
    t.update(doc.ref, { ...moveTo(doc, "confirmed"), advance: doc.get("paid") ?? 0, advanceWaivedBy: staff.name });
    record(t, staff, `Let ${doc.get("reference")} start without the full advance`);
    queue(t, "order-confirmed", aboutOrder(doc), words(doc));
    return "saved";
  });

/**
 * Notes a payment that has really been received or given back. The id comes from
 * the browser, so pressing the button twice still makes one record.
 */
export async function addPayment(staff: Staff, { id, order, ...payment }: ActionData<"payment.add">) {
  return database().runTransaction(async (t) => {
    const ref = payments().doc(id);
    const [doc, earlier] = await t.getAll(orders().doc(order), ref);
    if (!doc?.exists) return "not-found";
    if (earlier?.exists) return "saved";
    const stage = orderState(doc.get("stage"));
    const paid = (doc.get("paid") as number | undefined) ?? 0;
    if (payment.kind === "received" && stage === "cancelled") return "changed";
    const after = payment.kind === "received" ? paid + payment.amount : paid - payment.amount;
    if (after > doc.get("total")) return "too-much";
    if (after < 0) return "refund-too-much";
    t.create(ref, { ...payment, order, reference: doc.get("reference"), name: doc.get("contact.name"), by: staff.name, byUid: staff.uid, voided: null, createdAt: Timestamp.now() });
    const starts = stage === "awaiting-advance" && after >= doc.get("advance");
    t.update(doc.ref, { paid: after, updatedAt: Timestamp.now(), ...(starts && moveTo(doc, "confirmed")) });
    record(t, staff, `Recorded ${payment.kind === "received" ? "a payment" : "a refund"} of ₹${payment.amount.toLocaleString("en-IN")} for ${doc.get("reference")}`);
    if (payment.kind === "refund") queue(t, "refund-made", aboutOrder(doc), { amount: formatRupees(payment.amount) });
    else if (starts) queue(t, "order-confirmed", aboutOrder(doc), words(doc, after));
    else queue(t, "payment-received", aboutOrder(doc), { ...words(doc, after), amount: formatRupees(payment.amount) });
    return "saved";
  });
}

/** Payments are never deleted. A mistake is crossed out, with the reason. */
export async function voidPayment(staff: Staff, { payment, reason }: ActionData<"payment.void">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(payments().doc(payment));
    if (!doc.exists) return "not-found";
    if (doc.get("voided")) return "saved";
    if (doc.get("method") === "online") return "online-payment";
    const order = await t.get(orders().doc(doc.get("order") as string));
    if (!order.exists) return "not-found";
    const received = doc.get("kind") === "received";
    const after = ((order.get("paid") as number | undefined) ?? 0) + (received ? -1 : 1) * (doc.get("amount") as number);
    if (after < 0) return "refund-too-much";
    if (after > order.get("total")) return "too-much";
    t.update(doc.ref, { voided: { reason, at: Timestamp.now(), by: staff.name } });
    const back = orderState(order.get("stage")) === "confirmed" && after < order.get("advance");
    t.update(order.ref, { paid: after, updatedAt: Timestamp.now(), ...(back && moveTo(order, "awaiting-advance")) });
    record(t, staff, `Crossed out a payment for ${order.get("reference")}`);
    return "saved";
  });
}

const LIMIT = 3000;

/** Figures counted from real records only. Months follow the calendar in India. */
export async function report(months: number) {
  const [year = 0, month = 1] = todayInIndia().split("-").map(Number);
  const keys = Array.from({ length: months }, (_, i) => new Date(Date.UTC(year, month - months + i, 1)).toISOString().slice(0, 7));
  const start = `${keys[0]}-01`;
  const from = Timestamp.fromDate(new Date(`${start}T00:00:00+05:30`));
  const db = database();
  const [sent, made, money] = await Promise.all([
    db.collection("enquiries").where("createdAt", ">=", from).select("createdAt", "status", "garment.type").limit(LIMIT).get(),
    orders().where("createdAt", ">=", from).select("createdAt", "stage", "total").limit(LIMIT).get(),
    paymentsSince(start, LIMIT),
  ]);
  const monthOf = (at: unknown) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format((at as Timestamp).toDate()).slice(0, 7);
  const rows = new Map(keys.map((key) => [key, { key, enquiries: 0, orders: 0, value: 0, received: 0 }]));
  const garments = new Map<string, number>();
  let approved = 0;
  for (const doc of sent.docs) {
    const at = rows.get(monthOf(doc.get("createdAt")));
    if (at) at.enquiries += 1;
    if (doc.get("status") === "approved") approved += 1;
    const garment = garmentLabel(doc.get("garment.type") as string);
    garments.set(garment, (garments.get(garment) ?? 0) + 1);
  }
  let cancelled = 0;
  for (const doc of made.docs) {
    if (doc.get("stage") === "cancelled") { cancelled += 1; continue; }
    const at = rows.get(monthOf(doc.get("createdAt")));
    if (at) { at.orders += 1; at.value += doc.get("total") as number; }
  }
  for (const p of money) {
    const at = rows.get(p.paidOn.slice(0, 7));
    if (at && !p.voided) at.received += p.kind === "received" ? p.amount : -p.amount;
  }
  const list = [...rows.values()];
  const sum = (pick: (r: (typeof list)[number]) => number) => list.reduce((total, r) => total + pick(r), 0);
  return {
    months: list,
    garments: [...garments].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    enquiries: sum((r) => r.enquiries),
    approved,
    orders: sum((r) => r.orders),
    cancelled,
    value: sum((r) => r.value),
    received: sum((r) => r.received),
    /** True when there is more than one report can count. */
    partial: [sent.size, made.size, money.length].some((n) => n >= LIMIT),
  };
}
