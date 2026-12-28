import "server-only";
import { randomUUID } from "node:crypto";
import { FieldValue, Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import type { ActionData } from "@/lib/admin/shapes";
import { enquiryStep, orderStep } from "@/lib/admin/workflow";
import type { MeasureValues } from "@/lib/enquiry/measurements";
import type { Unit } from "@/lib/enquiry/options";
import { indianMobile, todayInIndia } from "@/lib/enquiry/schema";
import { referenceCode } from "@/lib/orders/schema";
import { enquiryStatus, enquiryStatuses, orderState, type EnquiryStatus } from "@/lib/orders/stages";
import { activityAbout, record } from "../activity";
import { appointments, listAppointments } from "../bookings";
import { inWords } from "../measurements";
import { aboutEnquiry, queue } from "../messages/queue";
import { describe, formatDay, formatRupees, garmentName, isExpired, readQuestions, owesBalance, readQuotation, setWhatsApp, stateOf, when, writeAnswer } from "../orders";
import { pictures as cloudinary, database, users } from "../services";
import { listShopOrders } from "../shop";
import { readPage } from "./list";
import type { Staff } from "./staff";
import { listOpenVisits, readVisitRow } from "./visits";

const enquiries = () => database().collection("enquiries");
const orders = () => database().collection("orders");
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

/** Where the words for the customer would read oddly to staff. */
const staffWords: Partial<Record<EnquiryStatus, string>> = { new: "New", "needs-info": "Waiting for information", quoted: "With the customer" };
const stateForStaff = (status: EnquiryStatus, order: DocumentSnapshot | undefined) => {
  const state = stateOf(status, order);
  return { ...state, label: (order?.exists ? undefined : staffWords[status]) ?? state.label };
};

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
    label: staffWords[status] ?? enquiryStatuses[status].label,
    /** Something new to read: the customer has answered our question. */
    answered: status === "in-review" && readQuestions(doc).at(-1)?.answeredBy === "customer",
    draft: doc.get("quotationDraft") ? { by: doc.get("quotationDraft.by") as string, at: when(doc.get("quotationDraft.at")) } : null,
  };
};
export type EnquiryRow = ReturnType<typeof row>;

export const enquiryViews = {
  todo: { label: "To answer", statuses: ["new", "in-review", "changes-requested"] },
  new: { label: "New", statuses: ["new"] },
  review: { label: "In review", statuses: ["in-review", "changes-requested"] },
  info: { label: "Waiting for information", statuses: ["needs-info"] },
  waiting: { label: "Waiting for approval", statuses: ["quoted"] },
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
  const code = referenceCode(typed);
  const query = phone
    ? enquiries().where("customer.phone", "==", `+91${phone}`)
    : /^[2-9A-Z]{7}$/.test(code) ? enquiries().where("reference", "==", `AF-${code}`) : null;
  if (!query) return [];
  const found = await query.limit(50).get();
  return found.docs.map(row).sort((a, b) => (b.sentAt ?? "").localeCompare(a.sentAt ?? ""));
}

export const quotationViews = {
  all: { label: "All sent", statuses: ["quoted", "changes-requested", "approved", "declined"] },
  waiting: { label: "With the customer", statuses: ["quoted"] },
  changes: { label: "Changes requested", statuses: ["changes-requested"] },
  approved: { label: "Approved", statuses: ["approved"] },
  declined: { label: "Declined", statuses: ["declined"] },
} as const satisfies Record<string, { label: string; statuses: EnquiryStatus[] }>;
export type QuotationViewName = keyof typeof quotationViews;

const drafts = () => enquiries().orderBy("quotationDraft.at", "desc");
/** Quotations somebody has begun and not sent, the latest first. */
export const listDrafts = async () => (await drafts().limit(100).get()).docs.map(row);

export async function listQuotations(view: QuotationViewName, after?: string) {
  const { docs, more } = await readPage(enquiries(), enquiries().where("status", "in", quotationViews[view].statuses), after);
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

export async function getEnquiryForStaff(id: string) {
  if (!goodId(id)) return null;
  const doc = await enquiries().doc(id).get();
  if (!doc.exists) return null;
  const [quotes, order, visit, sameNumber, activity] = await Promise.all([
    doc.ref.collection("quotations").get(), orders().doc(id).get(), appointments().doc(id).get(),
    enquiries().where("customer.phone", "==", doc.get("customer.phone")).limit(20).get(),
    activityAbout([id]),
  ]);
  const status = enquiryStatus(doc.get("status"));
  return {
    ...row(doc),
    /** The gallery picture or product they chose. Own pictures only have an address of their own. */
    idea: (doc.get("design.idea") as { id: string; caption: string; src: string | null } | null | undefined) ?? null,
    customer: doc.get("customer") as Contact,
    hasAccount: Boolean(doc.get("customerUid")),
    state: stateForStaff(status, order),
    details: answers(doc),
    pictures: ((doc.get("pictures") as unknown[] | undefined) ?? []).length,
    whatsapp: doc.get("consent.whatsapp") === true,
    note: (doc.get("staffNote") as string | null | undefined) ?? "",
    questions: readQuestions(doc),
    step: order.exists ? orderStep(orderState(order.get("stage")), owesBalance(order)) : enquiryStep(status),
    activity,
    quotationId: (doc.get("quotationId") as string | undefined) ?? null,
    draft: readDraft(doc),
    quotations: quotes.docs
      .flatMap((q) => {
        const quotation = readQuotation(q);
        return quotation
          ? [{ id: q.id, ...quotation, expired: isExpired(quotation), answer: (q.get("response.note") as string | undefined) || null, answeredAt: when(q.get("response.at")), sentBy: (q.get("sentBy") as string | undefined) ?? null }]
          : [];
      })
      .sort((a, b) => b.number - a.number),
    hasOrder: order.exists,
    /** The order is delivered or cancelled, so its personal details may be deleted when the customer asks. */
    orderIsOver: order.exists && ["delivered", "cancelled"].includes(orderState(order.get("stage"))),
    /** When their pictures and measurements were deleted at their request. */
    erasedAt: when(doc.get("erasedAt")),
    visit: visit.exists ? readVisitRow(visit) : null,
    /** Written down by staff before 28 December 2026. Only shown, never asked for again. */
    measured: measuredBy(doc),
    /** Others still open from the same mobile number, so nobody quotes twice for one outfit. */
    alsoOpen: sameNumber.docs.filter((other) => other.id !== id).map(row).filter((other) => !["approved", "declined", "closed"].includes(other.status)),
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

type Draft = Omit<ActionData<"quotation.draft">, "enquiry" | "seen"> & { by: string; at: Timestamp };
const readDraft = (doc: DocumentSnapshot) => {
  const draft = doc.get("quotationDraft") as Draft | undefined;
  return draft ? { ...draft, at: draft.at.toDate().toISOString() } : null;
};

export async function setEnquiryStatus(staff: Staff, { enquiry, to }: ActionData<"enquiry.status">) {
  const ref = enquiries().doc(enquiry);
  return database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    if (!doc.exists) return "not-found";
    const now = enquiryStatus(doc.get("status"));
    if (now === to) return "saved";
    const allowed = to === "closed" ? now !== "approved" : ["new", "needs-info", "closed", "declined"].includes(now);
    if (!allowed) return "changed";
    if (now === "quoted") t.update(ref.collection("quotations").doc(doc.get("quotationId") as string), { status: "replaced" });
    t.update(ref, { status: to, updatedAt: Timestamp.now(), ...(to === "closed" && { quotationDraft: FieldValue.delete() }) });
    const did = to === "closed" ? "Closed" : now === "new" ? "Started reviewing" : now === "needs-info" ? "Went on without an answer for" : "Opened again";
    record(t, staff, `${did} ${doc.get("reference")}`, enquiry);
    return "saved";
  });
}

/** Asks the customer for something that is missing. One question is open at a time. */
export async function askCustomer(staff: Staff, { enquiry, question }: ActionData<"enquiry.ask">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(enquiries().doc(enquiry));
    if (!doc.exists) return "not-found";
    if (!["new", "in-review", "changes-requested"].includes(enquiryStatus(doc.get("status")))) return "changed";
    const now = Timestamp.now();
    t.update(doc.ref, {
      status: "needs-info", updatedAt: now,
      questions: FieldValue.arrayUnion({ id: randomUUID(), text: question, askedAt: now, askedBy: staff.name, answer: null, answeredAt: null, answeredBy: null }),
    });
    record(t, staff, `Asked the customer a question about ${doc.get("reference")}`, enquiry);
    queue(t, "info-needed", aboutEnquiry(doc));
    return "saved";
  });
}

/** For an answer that came by phone or WhatsApp. It stays marked as written down by staff. */
export async function answerForCustomer(staff: Staff, { enquiry, question, answer }: ActionData<"enquiry.answer">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(enquiries().doc(enquiry));
    return doc.exists ? writeAnswer(t, doc, question, answer, staff) : "not-found";
  });
}

/** For a customer who tells staff, or replies STOP. Staff can only turn updates off, never on. */
export async function stopWhatsApp(staff: Staff, { enquiry }: ActionData<"enquiry.no-whatsapp">) {
  const done = await setWhatsApp(enquiry, false, (doc, t) => {
    record(t, staff, `Stopped WhatsApp updates for ${doc.get("reference")}`, enquiry);
    return true;
  });
  return done ? "saved" : "not-found";
}

export async function saveEnquiryNote(staff: Staff, { enquiry, note }: ActionData<"enquiry.note">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(enquiries().doc(enquiry));
    if (!doc.exists) return "not-found";
    t.update(doc.ref, { staffNote: note });
    record(t, staff, `Changed the staff note on ${doc.get("reference")}`, enquiry);
    return "saved";
  });
}

/**
 * Keeps an unfinished quotation. Only staff see it. `seen` is the draft on the
 * screen, so that nobody writes over a colleague's without knowing.
 */
export async function saveDraft(staff: Staff, { enquiry, seen, ...draft }: ActionData<"quotation.draft">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(enquiries().doc(enquiry));
    if (!doc.exists) return "not-found";
    const status = enquiryStatus(doc.get("status"));
    if (status === "approved" || status === "closed" || (readDraft(doc)?.at ?? null) !== seen) return "changed";
    const now = Timestamp.now();
    t.update(doc.ref, { quotationDraft: { ...draft, by: staff.name, at: now }, updatedAt: now, ...(status === "new" && { status: "in-review" }) });
    record(t, staff, `Saved a quotation draft for ${doc.get("reference")}`, enquiry);
    return "saved";
  });
}

export async function dropDraft(staff: Staff, { enquiry }: ActionData<"quotation.discard">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(enquiries().doc(enquiry));
    if (!doc.exists) return "not-found";
    if (!doc.get("quotationDraft")) return "saved";
    t.update(doc.ref, { quotationDraft: FieldValue.delete(), updatedAt: Timestamp.now() });
    record(t, staff, `Deleted the quotation draft for ${doc.get("reference")}`, enquiry);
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
    t.update(ref, { status: "quoted", quotationId: quotation.id, quotationDraft: FieldValue.delete(), updatedAt: Timestamp.now() });
    record(t, staff, `Sent quotation ${number} for ${doc.get("reference")}: ${formatRupees(total)}`, data.enquiry);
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

/** By mobile number or email, among accounts and guests. */
export async function searchCustomers(typed: string) {
  const phone = indianMobile(typed);
  const email = /^\S+@\S+\.\S+$/.test(typed) ? typed.toLowerCase() : null;
  if (!phone && !email) return [];
  const accounts = database().collection("customers");
  const [docs, guests] = await Promise.all([
    phone
      ? accounts.where("phone", "==", `+91${phone}`).limit(20).get().then((found) => found.docs)
      : users().getUserByEmail(email as string).then(async (user) => [await accounts.doc(user.uid).get()], () => []),
    enquiries().where(phone ? "customer.phone" : "customer.email", "==", phone ? `+91${phone}` : email).limit(50).get(),
  ]);
  const own = docs.filter((doc) => doc.exists);
  const known = own.length ? (await users().getUsers(own.map((doc) => ({ uid: doc.id })))).users : [];
  return [
    ...own.map((doc) => ({ id: doc.id, name: (doc.get("name") as string) || "No name", phone: (doc.get("phone") as string | null) ?? null, email: known.find((user) => user.uid === doc.id)?.email ?? "", since: when(doc.get("createdAt")) })),
    ...onePerNumber(guests.docs.filter((doc) => !doc.get("customerUid")).sort((a, b) => (when(b.get("createdAt")) ?? "").localeCompare(when(a.get("createdAt")) ?? ""))),
  ];
}

/** People who sent an enquiry without an account, one row for each mobile number. */
export async function listGuests() {
  return onePerNumber((await enquiries().where("customerUid", "==", null).orderBy("createdAt", "desc").limit(200).get()).docs);
}

function onePerNumber(docs: DocumentSnapshot[]) {
  const guests = new Map<string, { id: string; name: string; phone: string; email: string; since: string | null }>();
  for (const doc of docs) {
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
  const ids = found.docs.map((doc) => doc.id);
  const [orderDocs, bought, visits, activity] = await Promise.all([
    ids.length ? database().getAll(...ids.map((each) => orders().doc(each))) : [],
    // Only somebody with an account can order from the shop
    guest ? [] : listShopOrders(id), guest ? guestVisits(ids) : listAppointments(id), activityAbout(ids),
  ]);
  return {
    ...person,
    guest,
    bought: bought.map(({ id: order, reference, name, total, label, placedAt }) => ({ id: order, reference, name, total, label, placedAt })),
    visits,
    activity: activity.slice(0, 40),
    enquiries: found.docs
      .map((doc, i) => ({ ...row(doc), label: stateForStaff(enquiryStatus(doc.get("status")), orderDocs[i]).label, hasOrder: Boolean(orderDocs[i]?.exists) }))
      .sort((a, b) => (b.sentAt ?? "").localeCompare(a.sentAt ?? "")),
  };
}

const guestVisits = async (ids: string[]) => (ids.length ? (await database().getAll(...ids.map((id) => appointments().doc(id)))).filter((doc) => doc.exists).map(readVisitRow) : []);

export async function countRequests() {
  const count = async (statuses: EnquiryStatus[]) => (await enquiries().where("status", "in", statuses).count().get()).data().count;
  const [fresh, review, changes, info, waiting, begun, visits] = await Promise.all([
    count(["new"]), count(["in-review"]), count(["changes-requested"]), count(["needs-info"]), count(["quoted"]), drafts().count().get(), listOpenVisits(),
  ]);
  const today = todayInIndia();
  return { fresh, review, changes, info, waiting, drafts: begun.data().count, visitsToConfirm: visits.requested.length, visitsProposed: visits.proposed.length, visitsConfirmed: visits.confirmed.length, nextVisits: visits.confirmed.filter((v) => (v.confirmed?.date ?? "") >= today).slice(0, 4) };
}
