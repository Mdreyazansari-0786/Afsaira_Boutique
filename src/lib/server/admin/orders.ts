import "server-only";
import { FieldValue, Timestamp, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import type { ActionData } from "@/lib/admin/shapes";
import { orderStep } from "@/lib/admin/workflow";
import { garmentLabel } from "@/lib/enquiry/options";
import { indianMobile, todayInIndia } from "@/lib/enquiry/schema";
import { referenceCode, type Address } from "@/lib/orders/schema";
import { isStage, orderState, orderWords, paymentMethods, deliveryMethods, reworkStages, shopStageIds, type OrderState, type QualityCheck } from "@/lib/orders/stages";
import { activityAbout, record } from "../activity";
import { tellPaid, tellFinished } from "../messages/orders";
import { aboutOrder, queue } from "../messages/queue";
import { formatDay, formatRupees, garmentName, isShop, label, moveTo, orderProgress, owesBalance, when, type Delivery } from "../orders";
import { hasParcel, readParcel } from "../parcels";
import { numbered, readMoney } from "../receipts";
import { database } from "../services";
import { putBack, readItems } from "../shop";
import { answers, measuredBy } from "./enquiries";
import { readPage } from "./list";
import type { Staff } from "./staff";

const orders = () => database().collection("orders");
const payments = () => database().collection("payments");

const row = (doc: DocumentSnapshot) => {
  const stage = orderState(doc.get("stage"));
  const expectedBy = (doc.get("expectedBy") as string | null | undefined) ?? null;
  const shop = isShop(doc);
  const active = stage !== "delivered" && stage !== "cancelled";
  return {
    id: doc.id,
    reference: doc.get("reference") as string,
    name: doc.get("contact.name") as string,
    garment: garmentName(doc),
    garmentType: doc.get("garment.type") as string,
    city: (doc.get("address.city") as string | undefined) ?? "",
    stage,
    label: orderWords(stage, shop).label,
    /** Finished pieces from the shop, or an outfit to be stitched. */
    shop,
    payBy: (doc.get("payBy") as "online" | "cod" | undefined) ?? null,
    expectedBy,
    late: active && stage !== "dispatched" && expectedBy !== null && expectedBy < todayInIndia(),
    total: doc.get("total") as number,
    advance: doc.get("advance") as number,
    paid: (doc.get("paid") as number | undefined) ?? 0,
    delivery: (doc.get("delivery") as Delivery | undefined) ?? null,
    parcel: readParcel(doc),
    owes: owesBalance(doc),
    step: orderStep(stage, owesBalance(doc), shop),
  };
};
export type OrderRow = ReturnType<typeof row>;

export const orderViews = {
  open: { label: "In progress", stages: ["awaiting-advance", "confirmed", "cutting", "stitching", "finishing", "quality-check", "ready", "dispatched"] },
  advance: { label: "Waiting for the advance", stages: ["awaiting-advance"] },
  making: { label: "Being made", stages: ["confirmed", "cutting", "stitching", "finishing"] },
  quality: { label: "Quality check", stages: ["quality-check"] },
  ready: { label: "Ready", stages: ["ready"] },
  sent: { label: "On its way", stages: ["dispatched"] },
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
  const code = referenceCode(typed);
  const query = phone
    ? orders().where("contact.phone", "==", `+91${phone}`)
    : /^[2-9A-Z]{7}$/.test(code) ? orders().where("reference", "==", `AF-${code}`) : null;
  return query ? (await query.limit(50).get()).docs.map(row) : [];
}

/** Orders at certain stages, the most urgent first. */
export async function ordersAt(stages: OrderState[]) {
  const found = await orders().where("stage", "in", stages).limit(300).get();
  return found.docs.map(row).sort((a, b) => (a.expectedBy ?? "9").localeCompare(b.expectedBy ?? "9"));
}

export async function countOrders() {
  const [open, delivered, all] = await Promise.all([ordersAt([...orderViews.open.stages]), orders().where("stage", "==", "delivered").count().get(), orders().count().get()]);
  const at = (step: OrderRow["step"]) => open.filter((o) => o.step === step).length;
  const soon = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + 7 * 864e5));
  const making = open.filter((o) => o.step === "production" || o.step === "quality");
  return {
    advance: at("advance"),
    production: at("production"),
    quality: at("quality"),
    balance: at("balance"),
    dispatch: at("dispatch"),
    way: at("way"),
    /** Finished pieces, paid or to be paid at the door, that still have to be packed or sent. */
    shop: open.filter((o) => o.shop && o.step === "dispatch").length,
    total: all.data().count,
    unpaid: open.filter((o) => o.stage === "awaiting-advance").length,
    confirmed: open.filter((o) => o.stage !== "awaiting-advance").length,
    delivered: delivered.data().count,
    late: open.filter((o) => o.late).length,
    soon: making.filter((o) => o.expectedBy !== null && o.expectedBy <= soon).slice(0, 5),
  };
}

const paymentRow = (doc: DocumentSnapshot) => ({
  ...readMoney(doc),
  order: doc.get("order") as string,
  reference: doc.get("reference") as string,
  name: doc.get("name") as string,
  method: doc.get("method") === "online" ? "Razorpay" : label(paymentMethods, doc.get("method")),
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

/** Money that has really arrived this month, less what was given back. Razorpay's own notice or a member of staff stands behind every payment. */
export async function receivedThisMonth() {
  const money = await paymentsSince(`${todayInIndia().slice(0, 7)}-01`, LIMIT);
  return money.reduce((sum, p) => (p.voided ? sum : sum + (p.kind === "received" ? p.amount : -p.amount)), 0);
}

export async function getOrderForStaff(id: string) {
  if (!/^[\w-]{1,64}$/.test(id)) return null;
  const [doc, enquiry, paid, activity] = await Promise.all([
    orders().doc(id).get(), database().collection("enquiries").doc(id).get(), payments().where("order", "==", id).limit(200).get(), activityAbout([id]),
  ]);
  if (!doc.exists) return null;
  return {
    ...row(doc),
    ...orderProgress(doc),
    contact: doc.get("contact") as { name: string; phone: string; email: string | null },
    address: doc.get("address") as Address,
    items: doc.get("items") as { label: string; amount: number }[] | undefined,
    /** What to pack. */
    pack: readItems(doc),
    wish: (doc.get("note") as string | null | undefined) ?? null,
    note: (doc.get("staffNote") as string | null | undefined) ?? "",
    cancelled: orderState(doc.get("stage")) === "cancelled" ? ((doc.get("cancelled.reason") as string | undefined) ?? null) : null,
    /** What the workroom needs from the enquiry. */
    make: enquiry.exists && !doc.get("erasedAt") ? { details: answers(enquiry), measured: measuredBy(enquiry), pictures: ((enquiry.get("pictures") as unknown[] | undefined) ?? []).length } : null,
    createdAt: when(doc.get("createdAt")),
    /** When the enquiry that led to it arrived. */
    sentAt: when(enquiry.get("createdAt")),
    quality: ((doc.get("quality") as Quality[] | undefined) ?? []).map((q) => ({ ...q, at: when(q.at) })).reverse(),
    released: (doc.get("balanceReleased.reason") as string | undefined) ?? null,
    erasedAt: when(doc.get("erasedAt")),
    activity,
    payments: paid.docs.map(paymentRow).sort((a, b) => b.paidOn.localeCompare(a.paidOn)),
  };
}

const words = (doc: DocumentSnapshot, paid = (doc.get("paid") as number | undefined) ?? 0) => {
  const left = (doc.get("total") as number) - paid;
  return { amount: paid > 0 ? formatRupees(paid) : null, left: left > 0 ? formatRupees(left) : null, date: doc.get("expectedBy") ? formatDay(doc.get("expectedBy") as string) : null };
};

/** One look at a finished outfit. Kept whatever the outcome. */
type Quality = { passed: boolean; checks: QualityCheck[]; note: string | null; backTo: OrderState | null; by: string; at: Timestamp };

type Work = (doc: DocumentSnapshot, t: Transaction) => string | Promise<string>;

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
    // The design is gone, so there is nothing left to work from
    if (doc.get("erasedAt")) return "erased";
    if (now !== from) return "changed";
    if (now === "awaiting-advance") return "advance-first";
    const shop = isShop(doc);
    // Finished pieces are packed and sent. Nothing is made, and a cancelled order has given its pieces back.
    if (shop && (now === "cancelled" || !(shopStageIds as readonly OrderState[]).includes(to))) return "changed";
    let next: OrderState = to;
    if (now === "cancelled") {
      if (to !== "confirmed") return "changed";
      if (doc.get("paid") < doc.get("advance")) next = "awaiting-advance";
    }
    // Sending needs the delivery details, so here it can only be undoing a wrong "delivered"
    if (to === "dispatched" && now !== "delivered") return "changed";
    // An outfit can only have arrived after it was sent
    if (to === "delivered" && now !== "dispatched") return "changed";
    // Only the quality check makes an outfit ready. Otherwise "ready" is undoing a wrong "sent".
    if (to === "ready" && now !== "dispatched" && !(shop && now === "confirmed")) return "quality-first";
    if (now === "ready" && hasParcel(doc)) return "parcel-first";
    // Told once, when work first begins. Going back a step and forward again is no news.
    const begins = now === "confirmed" && (reworkStages as readonly OrderState[]).includes(next) && !doc.get("startedAt");
    t.update(doc.ref, { ...moveTo(doc, next), ...(now === "cancelled" && { balanceReleased: FieldValue.delete() }), ...(begins && { startedAt: Timestamp.now() }) });
    if (begins) queue(t, "production-started", aboutOrder(doc), { date: words(doc).date });
    record(t, staff, `Moved ${doc.get("reference")} from ${orderWords(now, shop).label} to ${orderWords(next, shop).label}`, order);
    if (next === "delivered") queue(t, "order-delivered", aboutOrder(doc), words(doc));
    return "saved";
  });

/** Lets a finished outfit through, or sends it back with what has to be done again. */
export const checkQuality = (staff: Staff, { order, result, checks, note, backTo }: ActionData<"order.quality">) =>
  change(order, (doc, t) => {
    if (orderState(doc.get("stage")) !== "quality-check") return "changed";
    const passed = result === "pass";
    const next = passed ? "ready" : (backTo as OrderState);
    const right = (Object.keys(checks) as QualityCheck[]).filter((check) => checks[check]);
    const entry: Quality = { passed, checks: right, note, backTo: passed ? null : next, by: staff.name, at: Timestamp.now() };
    t.update(doc.ref, { ...moveTo(doc, next), quality: FieldValue.arrayUnion(entry) });
    record(t, staff, passed ? `Passed ${doc.get("reference")} in the quality check` : `Sent ${doc.get("reference")} back to ${orderWords(next).label}: ${note}`, order);
    if (passed) tellFinished(t, doc);
    return "saved";
  });

/** Lets an outfit leave before the balance is paid. The money stays due. */
export const releaseBalance = (staff: Staff, { order, reason }: ActionData<"order.release">) =>
  change(order, (doc, t) => {
    if (orderState(doc.get("stage")) !== "ready" || !owesBalance(doc)) return "changed";
    t.update(doc.ref, { balanceReleased: { reason, by: staff.name, at: Timestamp.now() }, updatedAt: Timestamp.now() });
    queue(t, "order-ready", aboutOrder(doc), { left: words(doc).left });
    record(t, staff, `Let ${doc.get("reference")} leave with ${words(doc).left} still to pay: ${reason}`, order);
    return "saved";
  });

export const dispatchOrder = (staff: Staff, { order, method, courier, tracking }: ActionData<"order.dispatch">) =>
  change(order, (doc, t) => {
    const now = orderState(doc.get("stage"));
    if (now !== "ready" && now !== "dispatched") return "changed";
    if (now === "ready" && hasParcel(doc)) return "parcel-first";
    if (now === "ready" && owesBalance(doc)) return "balance-first";
    t.update(doc.ref, { ...moveTo(doc, "dispatched"), delivery: { method, courier: method === "courier" ? courier : null, tracking } });
    record(t, staff, `${now === "ready" ? "Sent" : "Changed the delivery of"} ${doc.get("reference")}: ${deliveryMethods[method].toLowerCase()}`, order);
    // Someone who collects the outfit does not need to hear that it is on its way
    if (now === "ready" && method !== "pickup") queue(t, "order-sent", aboutOrder(doc), { courier: method === "courier" ? courier : null, tracking });
    return "saved";
  });

export const setExpectedDate = (staff: Staff, { order, expectedBy }: ActionData<"order.date">) =>
  change(order, (doc, t) => {
    if (doc.get("expectedBy") === expectedBy) return "saved";
    t.update(doc.ref, { expectedBy, updatedAt: Timestamp.now() });
    if (isStage(orderState(doc.get("stage")))) queue(t, "date-changed", aboutOrder(doc), { date: formatDay(expectedBy) });
    record(t, staff, `Changed the date of ${doc.get("reference")} to ${formatDay(expectedBy)}`, order);
    return "saved";
  });

export const saveOrderNote = (staff: Staff, { order, note }: ActionData<"order.note">) =>
  change(order, (doc, t) => {
    t.update(doc.ref, { staffNote: note });
    record(t, staff, `Changed the staff note on ${doc.get("reference")}`, order);
    return "saved";
  });

export const cancelOrder = (staff: Staff, { order, reason }: ActionData<"order.cancel">) =>
  change(order, async (doc, t) => {
    const now = orderState(doc.get("stage"));
    if (now === "dispatched" || now === "delivered" || now === "cancelled") return "changed";
    if (hasParcel(doc)) return "parcel-first";
    const back = await putBack(t, doc);
    t.update(doc.ref, { ...moveTo(doc, "cancelled"), cancelled: { reason, at: Timestamp.now(), by: staff.name } });
    back();
    record(t, staff, `Cancelled ${doc.get("reference")}: ${reason}`, order);
    queue(t, "order-cancelled", aboutOrder(doc));
    return "saved";
  });

export const waiveAdvance = (staff: Staff, { order }: ActionData<"order.waive">) =>
  change(order, (doc, t) => {
    if (orderState(doc.get("stage")) !== "awaiting-advance" || isShop(doc)) return "changed";
    t.update(doc.ref, { ...moveTo(doc, "confirmed"), advance: doc.get("paid") ?? 0, advanceWaivedBy: staff.name });
    record(t, staff, `Let ${doc.get("reference")} start without the full advance`, order);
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
    const { onPayment, onOrder } = numbered(doc);
    t.create(ref, { ...payment, receipt: onPayment.receipt, part: payment.kind === "received" ? onPayment.part : null, order, reference: doc.get("reference"), name: doc.get("contact.name"), by: staff.name, byUid: staff.uid, voided: null, createdAt: Timestamp.now() });
    const starts = stage === "awaiting-advance" && after >= doc.get("advance");
    t.update(doc.ref, { paid: after, ...onOrder, updatedAt: Timestamp.now(), ...(starts && { ...moveTo(doc, "confirmed"), holdUntil: FieldValue.delete() }) });
    record(t, staff, `Recorded ${payment.kind === "received" ? "a payment" : "a refund"} of ${formatRupees(payment.amount)} for ${doc.get("reference")}`, order);
    if (payment.kind === "refund") queue(t, "refund-made", aboutOrder(doc), { amount: formatRupees(payment.amount) });
    else tellPaid(t, doc, after, { ...words(doc, after), amount: formatRupees(payment.amount) });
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
    record(t, staff, `Crossed out a payment of ${formatRupees(doc.get("amount") as number)} for ${order.get("reference")}: ${reason}`, order.id);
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
    orders().where("createdAt", ">=", from).select("createdAt", "stage", "total", "history").limit(LIMIT).get(),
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
  let days = 0;
  let delivered = 0;
  for (const doc of made.docs) {
    if (doc.get("stage") === "cancelled") { cancelled += 1; continue; }
    if (doc.get("stage") === "delivered") {
      const arrived = ((doc.get("history") as { stage: string; at: Timestamp }[] | undefined) ?? []).find((h) => h.stage === "delivered");
      if (arrived) {
        delivered += 1;
        days += (arrived.at.toMillis() - (doc.get("createdAt") as Timestamp).toMillis()) / 864e5;
      }
    }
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
    delivered,
    /** From the customer's approval to the door. Null until something has arrived. */
    averageDays: delivered ? Math.round(days / delivered) : null,
    value: sum((r) => r.value),
    received: sum((r) => r.received),
    /** True when there is more than one report can count. */
    partial: [sent.size, made.size, money.length].some((n) => n >= LIMIT),
  };
}
