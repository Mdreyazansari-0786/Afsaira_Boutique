import { Timestamp, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import type { VisitAnswer } from "@/shared/booking/schema";
import { clock, isOffered, isVisitType, lastDay, openDays, slotKey, visitTypes, type Taken, type VisitType } from "@/shared/booking/slots";
import { dayTimes } from "@/shared/enquiry/options";
import { todayInIndia } from "@/shared/enquiry/schema";
import { appointmentPurposes, appointmentStatuses, openAppointments, type AppointmentStatus } from "@/shared/orders/stages";
import { formatDay } from "@/shared/format";
import { record, theCustomer } from "./activity";
import { aboutVisit, queue } from "./messages/queue";
import { label, when } from "./orders";
import { database } from "./services";
import { readSettings } from "./site-settings";

/**
 * Appointments. A request holds its time until staff confirm it, propose another
 * or cancel, so nobody else can ask for the same one. `slots/{type_day_time}`
 * lists who holds a time and is changed in the same step as the appointment.
 */
export const appointments = () => database().collection("appointments");
export const enquiryOf = async (t: Transaction, doc: DocumentSnapshot) =>
  doc.get("enquiryId") ? t.get(database().collection("enquiries").doc(doc.get("enquiryId") as string)) : undefined;

export type Slot = { type: VisitType; date: string; time: string };
const slotRef = ({ type, date, time }: Slot) => database().collection("slots").doc(slotKey(type, date, time));

/** Reads who holds a time. Has to come before any write of the transaction. */
export async function lookAtSlot(t: Transaction, slot: Slot) {
  const doc = await t.get(slotRef(slot));
  const holders = (doc.get("holders") as string[] | undefined) ?? [];
  return {
    isFree: (id: string, atOnce: number) => holders.includes(id) || holders.length < atOnce,
    hold: (id: string) =>
      t.set(doc.ref, { ...slot, holders: [...holders.filter((h) => h !== id), id], expiresAt: Timestamp.fromMillis(Date.parse(`${slot.date}T00:00:00Z`) + 3 * 864e5) }),
    free: (id: string) => {
      if (holders.includes(id)) t.set(doc.ref, { holders: holders.filter((h) => h !== id) }, { merge: true });
    },
  };
}

const same = (a: Slot | null, b: Slot) => a?.type === b.type && a.date === b.date && a.time === b.time;

/** Lets go of the time an appointment holds and takes another. Returns the step that writes it, or null when the new time is full. */
export async function changeSlot(t: Transaction, doc: DocumentSnapshot, next: Slot | null, atOnce: number) {
  const held = (doc.get("slot") as Slot | null | undefined) ?? null;
  if (next && same(held, next)) return () => {};
  const [old, wanted] = [held && (await lookAtSlot(t, held)), next && (await lookAtSlot(t, next))];
  if (wanted && !wanted.isFree(doc.id, atOnce)) return null;
  return () => {
    old?.free(doc.id);
    wanted?.hold(doc.id);
    t.update(doc.ref, { slot: next });
  };
}

/** The days and times that can still be asked for. */
export async function freeTimes(type: VisitType) {
  const booking = await readSettings("booking");
  if (!booking[type].open) return [];
  const found = await database().collection("slots").where("date", ">=", todayInIndia()).where("date", "<=", lastDay(booking)).get();
  const taken: Taken = Object.fromEntries(found.docs.map((doc) => [doc.id, (doc.get("holders") as string[]).length]));
  return openDays(booking, type, taken);
}

export const typeOf = (doc: DocumentSnapshot): VisitType => (isVisitType(doc.get("type")) ? doc.get("type") : doc.get("where") ? "home" : "store");
type Proposal = { date: string; time: string; by: "staff" | "customer"; note: string | null };

/** One appointment in plain values, for customers and staff alike. */
export function readVisit(doc: DocumentSnapshot) {
  const status = (Object.hasOwn(appointmentStatuses, String(doc.get("status"))) ? doc.get("status") : "requested") as AppointmentStatus;
  const confirmed = (doc.get("confirmed") as { date: string; time: string; place: string } | null | undefined) ?? null;
  const proposed = status === "reschedule" ? ((doc.get("proposed") as Proposal | undefined) ?? null) : null;
  const typed = doc.get("preferredTime") as string;
  const early = dayTimes[typed as keyof typeof dayTimes];
  return {
    id: doc.id,
    reference: (doc.get("reference") as string | null | undefined) ?? null,
    type: typeOf(doc),
    kind: visitTypes[typeOf(doc)].label,
    purpose: label(appointmentPurposes, doc.get("purpose")),
    status, label: appointmentStatuses[status], open: (openAppointments as readonly string[]).includes(status),
    asked: { date: doc.get("preferredDate") as string, time: early ? early.label.toLowerCase() : clock(typed) },
    confirmed: confirmed && { ...confirmed, time: /^\d{2}:\d{2}$/.test(confirmed.time) ? clock(confirmed.time) : confirmed.time },
    proposed: proposed && { ...proposed, time: clock(proposed.time) },
    /** Where the customer is, for a home appointment. */
    where: (doc.get("where") as string | null | undefined) ?? null,
    note: (doc.get("note") as string | null | undefined) ?? null,
    createdAt: when(doc.get("createdAt")),
  };
}
export type Visit = ReturnType<typeof readVisit>;
/** The day that counts now, for sorting. */
export const dayOf = (visit: Visit) => visit.proposed?.date ?? (visit.status === "requested" ? visit.asked.date : (visit.confirmed?.date ?? visit.asked.date));

export async function listAppointments(uid: string) {
  const found = await appointments().where("customerUid", "==", uid).limit(100).get();
  return found.docs.map(readVisit).sort((a, b) => Number(b.open) - Number(a.open) || (a.open ? dayOf(a).localeCompare(dayOf(b)) : dayOf(b).localeCompare(dayOf(a))));
}

type VisitResult = "saved" | "not-found" | "changed" | "slot-taken";
/** A customer's answer. `isTheirs` says whether this person may speak for the appointment. */
export async function answerVisit(answer: VisitAnswer, isTheirs: (doc: DocumentSnapshot, enquiry: DocumentSnapshot | undefined) => boolean): Promise<VisitResult> {
  const booking = await readSettings("booking");
  return database().runTransaction(async (t) => {
    const doc = await t.get(appointments().doc(answer.appointment));
    const linked = doc.exists ? await enquiryOf(t, doc) : undefined;
    if (!doc.exists || !isTheirs(doc, linked)) return "not-found";
    const visit = readVisit(doc);
    const about = aboutVisit(doc, linked);
    const reference = visit.reference ? ` for ${visit.reference}` : "";
    const updatedAt = Timestamp.now();

    if (answer.answer === "cancel") {
      if (visit.status === "cancelled") return "saved";
      if (!visit.open) return "changed";
      const write = await changeSlot(t, doc, null, 1);
      write?.();
      t.update(doc.ref, { status: "cancelled", cancelledBy: "customer", updatedAt });
      record(t, theCustomer, `Cancelled their appointment${reference}`, linked?.id ?? null);
      queue(t, "staff-visit-off", about, { date: formatDay(dayOf(visit)) });
      return "saved";
    }
    if (answer.answer === "accept") {
      const { date, time, by } = (doc.get("proposed") as Proposal | undefined) ?? {};
      if (visit.status !== "reschedule" || by !== "staff" || !date || !time) return "changed";
      const place = (doc.get("proposedPlace") as string | undefined) ?? visit.where ?? "";
      t.update(doc.ref, { status: "confirmed", confirmed: { date, time, place }, proposed: null, updatedAt });
      record(t, theCustomer, `Accepted ${formatDay(date)} at ${clock(time)}${reference}`, linked?.id ?? null);
      queue(t, "visit-moved", about, { date: formatDay(date), time: clock(time), place });
      queue(t, "staff-visit-answer", about, { date: formatDay(date), time: clock(time), answer: "accepted" });
      return "saved";
    }
    const { date, time } = answer;
    if (!visit.open) return "changed";
    if (!isOffered(booking, visit.type, date, time)) return "slot-taken";
    const write = await changeSlot(t, doc, { type: visit.type, date, time }, booking[visit.type].atOnce);
    if (!write) return "slot-taken";
    write();
    const first = visit.status === "requested";
    // Before anything was agreed it is still the same request, only for another time
    t.update(doc.ref, first ? { preferredDate: date, preferredTime: time, updatedAt } : { status: "reschedule", proposed: { date, time, by: "customer", note: null } satisfies Proposal, updatedAt });
    record(t, theCustomer, `Asked for ${formatDay(date)} at ${clock(time)} instead${reference}`, linked?.id ?? null);
    queue(t, "staff-visit-answer", about, { date: formatDay(date), time: clock(time), answer: "asked for" });
    return "saved";
  });
}
