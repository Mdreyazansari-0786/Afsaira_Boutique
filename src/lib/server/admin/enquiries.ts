import "server-only";
import { Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import type { ActionData } from "@/lib/admin/shapes";
import { measurementsOf, measures, type MeasureValues } from "@/lib/enquiry/measurements";
import { dayTimes, type Unit } from "@/lib/enquiry/options";
import { indianMobile, todayInIndia } from "@/lib/enquiry/schema";
import { appointmentPurposes, appointmentStatuses, enquiryStatus, enquiryStatuses, type EnquiryStatus } from "@/lib/orders/stages";
import { addMeasurementRecord, inWords, measurementHistory } from "../measurements";
import { aboutEnquiry, aboutVisit, queue } from "../messages/queue";
import { describe, formatDay, garmentName, isExpired, label, readQuotation, setWhatsApp, stateOf, when } from "../orders";
import { pictures as cloudinary, database, users } from "../services";
import { readPage } from "./list";
import { record, type Staff } from "./staff";

const enquiries = () => database().collection("enquiries");
const orders = () => database().collection("orders");
const appointments = () => database().collection("appointments");
const goodId = (id: string) => /^[\w-]{1,64}$/.test(id);

type Contact = { name: string; phone: string; email: string | null };
/** Measurements that staff took or checked, in words. */
export function measuredBy(doc: DocumentSnapshot) {
  const measured = doc.get("measured") as Measured | undefined;
  return measured
    ? {
        note: measured.note,
        by: measured.by,
        at: when(measured.at),
        words: inWords(measured.values, measured.unit),
      }
    : null;
}

/** The customer's answers, headed for staff instead of for the customer. */
export const answers = (doc: DocumentSnapshot) => describe(doc).map(([title, answer]) => [title.replace("Your ", "Their "), answer] as const);

type Measured = { unit: Unit; values: MeasureValues; note: string | null; at: Timestamp; by: string };

const row = (doc: DocumentSnapshot) => {
  const status = enquiryStatus(doc.get("status"));
  return {
    id: doc.id,
    reference: doc.get("reference") as string,
    name: doc.get("customer.name") as string,
    garment: garmentName(doc),
    garmentType: doc.get("garment.type") as string,
    city: (doc.get("delivery.city") as string | undefined) ?? "",
    neededBy: (doc.get("delivery.neededBy") as string | undefined) ?? null,
    sentAt: when(doc.get("createdAt")),
    status,
    label: enquiryStatuses[status].label,
  };
};
export type EnquiryRow = ReturnType<typeof row>;

export const enquiryViews = {
  todo: { label: "To answer", statuses: ["new", "in-review", "changes-requested"] },
  waiting: { label: "Waiting for the customer", statuses: ["quoted"] },
  approved: { label: "Approved", statuses: ["approved"] },
  finished: { label: "Declined and closed", statuses: ["declined", "closed"] },
} as const satisfies Record<string, { label: string; statuses: EnquiryStatus[] }>;
export type EnquiryViewName = keyof typeof enquiryViews;

export async function listEnquiriesForStaff(view: EnquiryViewName, after?: string) {
  const { docs, more } = await readPage(enquiries(), enquiries().where("status", "in", enquiryViews[view].statuses), after);
  return { rows: docs.map(row), more };
}

/** By reference or mobile number, typed in any common way. */
export async function searchEnquiries(typed: string) {
  const phone = indianMobile(typed);
  const code = typed.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^AF/, "");
  const query = phone
    ? enquiries().where("customer.phone", "==", `+91${phone}`)
    : /^[2-9A-Z]{7}$/.test(code) ? enquiries().where("reference", "==", `AF-${code}`) : null;
  if (!query) return [];
  const found = await query.limit(50).get();
  return found.docs.map(row).sort((a, b) => (b.sentAt ?? "").localeCompare(a.sentAt ?? ""));
}

export async function listQuotations(after?: string) {
  const { docs, more } = await readPage(enquiries(), enquiries().where("status", "in", ["quoted", "changes-requested", "approved", "declined"]), after);
  const refs = docs.map((doc) => doc.ref.collection("quotations").doc(String(doc.get("quotationId") || "none")));
  const quotes = refs.length ? await database().getAll(...refs) : [];
  const rows = docs.flatMap((doc, i) => {
    const quotation = quotes[i]?.exists ? readQuotation(quotes[i]) : null;
    if (!quotation) return [];
    const { number, total, validUntil } = quotation;
    return [{ ...row(doc), number, total, validUntil, expired: quotation.status === "sent" && isExpired(quotation) }];
  });
  return { rows, more };
}

/** Enquiries where the customer asked to be measured in person, those still to do first. */
export async function listToMeasure() {
  const found = await enquiries().where("measurement.method", "==", "appointment").orderBy("createdAt", "desc").limit(200).get();
  return found.docs
    .filter((doc) => doc.get("status") !== "closed" && doc.get("status") !== "declined")
    .map((doc) => ({ ...row(doc), measuredAt: when(doc.get("measured.at")) }))
    .sort((a, b) => Number(Boolean(a.measuredAt)) - Number(Boolean(b.measuredAt)));
}

export async function listMeasuredAtHome(after?: string) {
  const { docs, more } = await readPage(enquiries(), enquiries().where("measurement.method", "==", "online"), after);
  return { rows: docs.map((doc) => ({ ...row(doc), measuredAt: when(doc.get("measured.at")) })), more };
}

export async function getEnquiryForStaff(id: string) {
  if (!goodId(id)) return null;
  const doc = await enquiries().doc(id).get();
  if (!doc.exists) return null;
  const [quotes, order, visit, history, sameNumber] = await Promise.all([
    doc.ref.collection("quotations").get(), orders().doc(id).get(), appointments().doc(id).get(), measurementHistory(id),
    enquiries().where("customer.phone", "==", doc.get("customer.phone")).limit(20).get(),
  ]);
  const measured = (doc.get("measured") as Measured | undefined) ?? null;
  const garment = doc.get("garment.type") as string;
  const home = doc.get("measurement") as { method: string; unit?: Unit; values?: MeasureValues };
  const status = enquiryStatus(doc.get("status"));
  return {
    ...row(doc),
    choices: { garment, fabric: doc.get("fabric.source") as string, occasion: doc.get("occasion.type") as string },
    customer: doc.get("customer") as Contact,
    hasAccount: Boolean(doc.get("customerUid")),
    state: stateOf(status, order),
    details: answers(doc),
    pictures: ((doc.get("pictures") as unknown[] | undefined) ?? []).length,
    whatsapp: doc.get("consent.whatsapp") === true,
    note: (doc.get("staffNote") as string | null | undefined) ?? "",
    quotationId: (doc.get("quotationId") as string | undefined) ?? null,
    quotations: quotes.docs
      .flatMap((q) => {
        const quotation = readQuotation(q);
        return quotation
          ? [{ id: q.id, ...quotation, expired: isExpired(quotation), answer: (q.get("response.note") as string | undefined) || null, answeredAt: when(q.get("response.at")), sentBy: (q.get("sentBy") as string | undefined) ?? null }]
          : [];
      })
      .sort((a, b) => b.number - a.number),
    hasOrder: order.exists,
    inPerson: home.method === "appointment",
    hasOwnFigures: Boolean(home.values && Object.keys(home.values).length),
    visit: visit.exists ? { status: label(appointmentStatuses, visit.get("status")), open: visit.get("status") === "requested" } : null,
    measured: measuredBy(doc),
    /** What staff wrote down before the latest correction. */
    earlierMeasurements: history.slice(1),
    /** Others still open from the same mobile number, so nobody quotes twice for one outfit. */
    alsoOpen: sameNumber.docs.filter((other) => other.id !== id).map(row).filter((other) => !["approved", "declined", "closed"].includes(other.status)),
    /** What the measuring form starts with. */
    toMeasure: {
      unit: measured?.unit ?? home.unit ?? "in",
      fields: measurementsOf(garment).all.map((key) => ({ id: key, label: measures[key].label, hint: measures[key].hint, value: String(measured?.values[key] ?? home.values?.[key] ?? "") })),
    },
  };
}
export type StaffEnquiry = NonNullable<Awaited<ReturnType<typeof getEnquiryForStaff>>>;

/** A two-minute link to a customer's private picture. */
export async function pictureLinkForStaff(id: string, index: number) {
  if (!goodId(id) || !Number.isInteger(index)) return null;
  const doc = await enquiries().doc(id).get();
  const picture = (doc.get("pictures") as { publicId: string; format: string }[] | undefined)?.[index];
  return picture
    ? cloudinary.utils.private_download_url(picture.publicId, picture.format, { type: "authenticated", resource_type: "image", expires_at: Math.floor(Date.now() / 1000) + 120 })
    : null;
}

export async function setEnquiryStatus(staff: Staff, { enquiry, to }: ActionData<"enquiry.status">) {
  const ref = enquiries().doc(enquiry);
  return database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    if (!doc.exists) return "not-found";
    const now = enquiryStatus(doc.get("status"));
    if (now === to) return "saved";
    const allowed = to === "closed" ? now !== "approved" : now === "new" || now === "closed" || now === "declined";
    if (!allowed) return "changed";
    if (now === "quoted") t.update(ref.collection("quotations").doc(doc.get("quotationId") as string), { status: "replaced" });
    t.update(ref, { status: to, updatedAt: Timestamp.now() });
    record(t, staff, `${to === "closed" ? "Closed" : now === "new" ? "Started reviewing" : "Opened again"} ${doc.get("reference")}`);
    return "saved";
  });
}

/** For a customer who tells staff, or replies STOP. Staff can only turn updates off, never on. */
export async function stopWhatsApp(staff: Staff, { enquiry }: ActionData<"enquiry.no-whatsapp">) {
  const done = await setWhatsApp(enquiry, false, (doc, t) => {
    record(t, staff, `Stopped WhatsApp updates for ${doc.get("reference")}`);
    return true;
  });
  return done ? "saved" : "not-found";
}

export async function saveEnquiryNote(staff: Staff, { enquiry, note }: ActionData<"enquiry.note">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(enquiries().doc(enquiry));
    if (!doc.exists) return "not-found";
    t.update(doc.ref, { staffNote: note });
    record(t, staff, `Changed the staff note on ${doc.get("reference")}`);
    return "saved";
  });
}

/** Kept beside the customer's own figures, never over them. */
export async function saveMeasurements(staff: Staff, { enquiry, unit, values, note }: ActionData<"enquiry.measure">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(enquiries().doc(enquiry));
    if (!doc.exists) return "not-found";
    addMeasurementRecord(t, null, {
      customerUid: (doc.get("customerUid") as string | null) ?? null, enquiryId: enquiry, reference: doc.get("reference"),
      garment: doc.get("garment"), unit, values, note, source: "afsaira", by: { uid: staff.uid, name: staff.name },
    });
    t.update(doc.ref, { measured: { unit, values, note, at: Timestamp.now(), by: staff.name }, updatedAt: Timestamp.now() });
    record(t, staff, `Saved measurements for ${doc.get("reference")}`);
    return "saved";
  });
}

/**
 * Sends a quotation. It takes the place of the one on the screen. If the customer
 * has answered in the meantime, or a colleague sent another, nothing is saved.
 */
export async function sendQuotation(staff: Staff, data: ActionData<"quotation.send">) {
  const ref = enquiries().doc(data.enquiry);
  return database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    if (!doc.exists) return "not-found";
    const earlier = await t.get(ref.collection("quotations"));
    const status = enquiryStatus(doc.get("status"));
    if (((doc.get("quotationId") as string | undefined) ?? null) !== data.replaces || status === "approved" || status === "closed") return "changed";
    const old = earlier.docs.find((q) => q.id === data.replaces);
    if (old?.get("status") === "sent") t.update(old.ref, { status: "replaced" });
    const number = earlier.docs.reduce((most, q) => Math.max(most, Number(q.get("number")) || 0), 0) + 1;
    const quotation = ref.collection("quotations").doc(`q${number}`);
    const { items, total, advance, expectedBy, validUntil, message } = data;
    t.create(quotation, { number, status: "sent", items, total, advance, expectedBy, validUntil, message, response: null, sentAt: Timestamp.now(), sentBy: staff.name });
    t.update(ref, { status: "quoted", quotationId: quotation.id, updatedAt: Timestamp.now() });
    record(t, staff, `Sent quotation ${number} for ${doc.get("reference")}`);
    queue(t, "quotation-ready", aboutEnquiry(doc), { date: formatDay(validUntil) });
    return "saved";
  });
}

export async function usualTerms() {
  const doc = await database().collection("settings").doc("quotations").get();
  return {
    /** Null until AFSAIRA has decided. The advance is then typed in for each quotation. */
    advancePercent: (doc.get("advancePercent") as number | null | undefined) ?? null,
    validDays: (doc.get("validDays") as number | undefined) ?? 14,
  };
}

export async function saveUsualTerms(staff: Staff, data: ActionData<"quotation.usual">) {
  await database().runTransaction(async (t) => {
    t.set(database().collection("settings").doc("quotations"), data);
    record(t, staff, "Changed the usual advance and price period");
  });
  return "saved";
}

const window = (id: unknown) => {
  const time = dayTimes[id as keyof typeof dayTimes];
  return time ? `${time.label.toLowerCase()} (${time.text.replace(/^\D/, (c) => c.toLowerCase())})` : "";
};

const visitRow = (doc: DocumentSnapshot) => {
  const confirmed = doc.get("confirmed") as { date: string; time: string; place: string } | null;
  return {
    id: doc.id,
    enquiryId: (doc.get("enquiryId") as string | null) ?? null,
    reference: (doc.get("reference") as string | null) ?? null,
    name: doc.get("customer.name") as string,
    phone: doc.get("customer.phone") as string,
    purpose: label(appointmentPurposes, doc.get("purpose")),
    asked: { date: doc.get("preferredDate") as string, time: window(doc.get("preferredTime")) },
    /** Where the customer is, for a measuring appointment. */
    where: (doc.get("where") as string | null | undefined) ?? null,
    confirmed,
    note: (doc.get("note") as string | null) ?? null,
    status: doc.get("status") as keyof typeof appointmentStatuses,
    label: label(appointmentStatuses, doc.get("status")),
  };
};
export type VisitRow = ReturnType<typeof visitRow>;

export async function listOpenVisits() {
  const found = await appointments().where("status", "in", ["requested", "confirmed"]).limit(300).get();
  const rows = found.docs.map(visitRow);
  return {
    requested: rows.filter((r) => r.status === "requested").sort((a, b) => a.asked.date.localeCompare(b.asked.date)),
    confirmed: rows.filter((r) => r.status === "confirmed").sort((a, b) => (a.confirmed?.date ?? "").localeCompare(b.confirmed?.date ?? "")),
  };
}

export async function listPastVisits(after?: string) {
  const { docs, more } = await readPage(appointments(), appointments().where("status", "in", ["completed", "cancelled"]), after, "updatedAt");
  return { rows: docs.map(visitRow), more };
}

const clock = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
};

export async function confirmAppointment(staff: Staff, { appointment, date, time, place }: ActionData<"appointment.confirm">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(appointments().doc(appointment));
    if (!doc.exists) return "not-found";
    if (doc.get("status") !== "requested" && doc.get("status") !== "confirmed") return "changed";
    const linked = doc.get("enquiryId") ? await t.get(enquiries().doc(doc.get("enquiryId") as string)) : undefined;
    t.update(doc.ref, { status: "confirmed", confirmed: { date, time: clock(time), place }, updatedAt: Timestamp.now() });
    queue(t, "visit-confirmed", aboutVisit(doc, linked), { date: formatDay(date), time: clock(time), place });
    record(t, staff, `Confirmed an appointment on ${date}${doc.get("reference") ? ` for ${doc.get("reference")}` : ""}`);
    return "saved";
  });
}

export async function finishAppointment(staff: Staff, { appointment, to }: ActionData<"appointment.finish">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(appointments().doc(appointment));
    if (!doc.exists) return "not-found";
    const status = doc.get("status");
    if (status === to) return "saved";
    if (status !== "confirmed" && !(status === "requested" && to === "cancelled")) return "changed";
    const linked = doc.get("enquiryId") ? await t.get(enquiries().doc(doc.get("enquiryId") as string)) : undefined;
    t.update(doc.ref, { status: to, ...(to === "cancelled" && { cancelledBy: "staff" }), updatedAt: Timestamp.now() });
    const day = doc.get("confirmed.date") as string | undefined;
    if (to === "cancelled") queue(t, "visit-cancelled", aboutVisit(doc, linked), { date: day ? formatDay(day) : null });
    record(t, staff, `${to === "completed" ? "Marked an appointment as done" : "Cancelled an appointment"}${doc.get("reference") ? ` for ${doc.get("reference")}` : ""}`);
    return "saved";
  });
}

export async function listAccounts(after?: string) {
  const from = database().collection("customers");
  const { docs, more } = await readPage(from, from, after);
  const found = docs.length ? await users().getUsers(docs.map((doc) => ({ uid: doc.id }))) : { users: [] };
  const emails = new Map(found.users.map((user) => [user.uid, user.email ?? ""]));
  return {
    rows: docs.map((doc) => ({ id: doc.id, name: (doc.get("name") as string) || "No name", phone: (doc.get("phone") as string | null) ?? null, email: emails.get(doc.id) ?? "", since: when(doc.get("createdAt")) })),
    more,
  };
}

/** People who sent an enquiry without an account, one row for each mobile number. */
export async function listGuests() {
  const found = await enquiries().where("customerUid", "==", null).orderBy("createdAt", "desc").limit(200).get();
  const guests = new Map<string, { id: string; name: string; phone: string; email: string; since: string | null }>();
  for (const doc of found.docs) {
    const { name, phone, email } = doc.get("customer") as Contact;
    if (!guests.has(phone)) guests.set(phone, { id: `guest-${doc.id}`, name, phone, email: email ?? "", since: when(doc.get("createdAt")) });
  }
  return [...guests.values()];
}

export async function getCustomerForStaff(id: string) {
  if (!/^[\w-]{1,128}$/.test(id)) return null;
  const guest = id.startsWith("guest-");
  let person: { name: string; phone: string | null; email: string; address: string | null };
  let theirs;
  if (guest) {
    const first = await enquiries().doc(id.slice(6)).get();
    if (!first.exists) return null;
    const { name, phone, email } = first.get("customer") as Contact;
    person = { name, phone, email: email ?? "", address: null };
    theirs = enquiries().where("customer.phone", "==", phone);
  } else {
    const [doc, user] = await Promise.all([database().collection("customers").doc(id).get(), users().getUser(id).catch(() => null)]);
    if (!doc.exists) return null;
    const a = doc.get("address") as Record<string, string> | null;
    person = {
      name: (doc.get("name") as string) || "No name", phone: (doc.get("phone") as string | null) ?? null, email: user?.email ?? "",
      address: a && [a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(", "),
    };
    theirs = enquiries().where("customerUid", "==", id);
  }
  const found = await theirs.limit(100).get();
  const orderDocs = found.empty ? [] : await database().getAll(...found.docs.map((doc) => orders().doc(doc.id)));
  return {
    ...person,
    guest,
    enquiries: found.docs
      .map((doc, i) => ({ ...row(doc), label: stateOf(enquiryStatus(doc.get("status")), orderDocs[i]).label, hasOrder: Boolean(orderDocs[i]?.exists) }))
      .sort((a, b) => (b.sentAt ?? "").localeCompare(a.sentAt ?? "")),
  };
}

export async function countRequests() {
  const count = async (statuses: EnquiryStatus[]) => (await enquiries().where("status", "in", statuses).count().get()).data().count;
  const [fresh, changes, waiting, visits] = await Promise.all([
    count(["new", "in-review"]), count(["changes-requested"]), count(["quoted"]), listOpenVisits(),
  ]);
  const today = todayInIndia();
  return { fresh, changes, waiting, visitsToConfirm: visits.requested.length, nextVisits: visits.confirmed.filter((v) => (v.confirmed?.date ?? "") >= today).slice(0, 4) };
}
