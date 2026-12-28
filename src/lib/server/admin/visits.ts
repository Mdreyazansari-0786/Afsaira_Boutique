import "server-only";
import { Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import type { ActionData } from "@/lib/admin/shapes";
import { clock } from "@/lib/booking/slots";
import { openAppointments } from "@/lib/orders/stages";
import { record } from "../activity";
import { appointments, changeSlot, dayOf, enquiryOf, readVisit, typeOf } from "../bookings";
import { aboutVisit, queue } from "../messages/queue";
import { formatDay } from "../orders";
import { database } from "../services";
import { readSettings } from "../site-settings";
import { readPage } from "./list";
import type { Staff } from "./staff";

/** Appointments as staff see and change them. */

export const readVisitRow = (doc: DocumentSnapshot) => ({
  ...readVisit(doc),
  /** The day and time that count now, as stored, to begin a form with. */
  now: (doc.get("slot") ?? doc.get("confirmed") ?? { date: doc.get("preferredDate"), time: "" }) as { date: string; time: string },
  enquiryId: (doc.get("enquiryId") as string | null | undefined) ?? null,
  name: doc.get("customer.name") as string, phone: doc.get("customer.phone") as string, email: (doc.get("customer.email") as string | null | undefined) ?? null,
});
export type VisitRow = ReturnType<typeof readVisitRow>;
const row = readVisitRow;

export async function listOpenVisits() {
  const found = await appointments().where("status", "in", openAppointments).limit(300).get();
  const rows = found.docs.map(row).sort((a, b) => dayOf(a).localeCompare(dayOf(b)));
  return {
    /** Waiting for AFSAIRA: new requests, and other times that customers asked for. */
    requested: rows.filter((r) => r.status === "requested" || r.proposed?.by === "customer"),
    proposed: rows.filter((r) => r.proposed?.by === "staff"),
    confirmed: rows.filter((r) => r.status === "confirmed"),
  };
}

export async function listPastVisits(after?: string) {
  const { docs, more } = await readPage(appointments(), appointments().where("status", "in", ["completed", "cancelled"]), after, "updatedAt");
  return { rows: docs.map(row), more };
}

/** Where to meet. A store visit needs the store's address, or nobody would know where to go. */
async function placeFor(doc: DocumentSnapshot, address: string | null) {
  return typeOf(doc) === "store" ? address : ((doc.get("where") as string | null) ?? address);
}

export async function confirmAppointment(staff: Staff, { appointment, date, time }: ActionData<"appointment.confirm">) {
  const [booking, store] = await Promise.all([readSettings("booking"), readSettings("store")]);
  return database().runTransaction(async (t) => {
    const doc = await t.get(appointments().doc(appointment));
    if (!doc.exists) return "not-found";
    const visit = readVisit(doc);
    if (!visit.open) return "changed";
    const place = await placeFor(doc, store.address);
    if (!place) return "no-store-address";
    const linked = await enquiryOf(t, doc);
    const write = await changeSlot(t, doc, { type: visit.type, date, time }, booking[visit.type].atOnce);
    if (!write) return "slot-taken";
    write();
    const before = doc.get("confirmed") as { date: string; time: string } | null | undefined;
    const moved = Boolean(before) && (before?.date !== date || before.time !== time);
    if (before && !moved && visit.status === "confirmed") return "saved";
    t.update(doc.ref, { status: "confirmed", confirmed: { date, time, place }, proposed: null, updatedAt: Timestamp.now() });
    queue(t, moved ? "visit-moved" : "visit-confirmed", aboutVisit(doc, linked), { date: formatDay(date), time: clock(time), place });
    record(t, staff, `${moved ? "Moved an appointment to" : "Confirmed an appointment on"} ${formatDay(date)} at ${clock(time)}${visit.reference ? ` for ${visit.reference}` : ""}`, linked?.id ?? null);
    return "saved";
  });
}

/** Asks the customer whether another time suits them. The time is held for them until they answer. */
export async function proposeAppointment(staff: Staff, { appointment, date, time, note }: ActionData<"appointment.propose">) {
  const [booking, store] = await Promise.all([readSettings("booking"), readSettings("store")]);
  return database().runTransaction(async (t) => {
    const doc = await t.get(appointments().doc(appointment));
    if (!doc.exists) return "not-found";
    const visit = readVisit(doc);
    if (!visit.open) return "changed";
    const place = await placeFor(doc, store.address);
    if (!place) return "no-store-address";
    const linked = await enquiryOf(t, doc);
    const write = await changeSlot(t, doc, { type: visit.type, date, time }, booking[visit.type].atOnce);
    if (!write) return "slot-taken";
    write();
    t.update(doc.ref, { status: "reschedule", proposed: { date, time, by: "staff", note }, proposedPlace: place, updatedAt: Timestamp.now() });
    queue(t, "visit-proposed", aboutVisit(doc, linked), { date: formatDay(date), time: clock(time), place, note });
    record(t, staff, `Proposed ${formatDay(date)} at ${clock(time)}${visit.reference ? ` for ${visit.reference}` : ""}`, linked?.id ?? null);
    return "saved";
  });
}

export async function finishAppointment(staff: Staff, { appointment, to }: ActionData<"appointment.finish">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(appointments().doc(appointment));
    if (!doc.exists) return "not-found";
    const visit = readVisit(doc);
    if (visit.status === to) return "saved";
    if (to === "completed" ? visit.status !== "confirmed" : !visit.open) return "changed";
    const linked = await enquiryOf(t, doc);
    if (to === "cancelled") (await changeSlot(t, doc, null, 1))?.();
    t.update(doc.ref, { status: to, proposed: null, ...(to === "cancelled" && { cancelledBy: "staff" }), updatedAt: Timestamp.now() });
    if (to === "cancelled") queue(t, "visit-cancelled", aboutVisit(doc, linked), { date: formatDay(dayOf(visit)) });
    record(t, staff, `${to === "completed" ? "Marked an appointment as completed" : "Cancelled an appointment"}${visit.reference ? ` for ${visit.reference}` : ""}`, linked?.id ?? null);
    return "saved";
  });
}
