import "server-only";
import { FieldValue, Timestamp, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import { privacy, terms } from "@/content/policies";
import { measures, type MeasureId } from "@/lib/enquiry/measurements";
import { dayTimes, fabrics, fits, garmentLabel, methods, occasions, regions, units, wearers } from "@/lib/enquiry/options";
import { todayInIndia, type Enquiry } from "@/lib/enquiry/schema";
import { quotationShape, type Address, type Answer, type Quotation, type Reply } from "@/lib/orders/schema";
import {
  appointmentPurposes, appointmentStatuses, deliveryMethods, enquiryStatus, enquiryStatuses, isStage, orderState, orderWords, stageIds,
  type EnquiryStatus, type OrderStage, type OrderState,
} from "@/lib/orders/stages";
import { parcelStatuses, trackingPage } from "@/lib/orders/parcels";
import { record, theCustomer } from "./activity";
import { measurementRecords } from "./measurements";
import { aboutEnquiry, aboutVisit, queue } from "./messages/queue";
import { moneyFor } from "./receipts";
import { pictures as cloudinary, database } from "./services";
import type { Customer } from "./session";

/**
 * Everything a customer may see or do with their enquiries and orders. Each
 * function checks ownership itself, and picks out fields one by one: staff notes
 * and other internal fields in the same record never reach a customer's page.
 */

const enquiries = () => database().collection("enquiries");
const orders = () => database().collection("orders");
const appointments = () => database().collection("appointments");

export const when = (value: unknown) => (value instanceof Timestamp ? value.toDate().toISOString() : null);
export const label = (options: object, id: unknown) => {
  const value = typeof id === "string" && Object.hasOwn(options, id) ? (options as Record<string, unknown>)[id] : undefined;
  return typeof value === "string" ? value : ((value as { label?: string } | undefined)?.label ?? "");
};
export const garmentName = (doc: DocumentSnapshot) => (doc.get("garment.other") as string | null) || garmentLabel(doc.get("garment.type"));

/** What to call the present state of an enquiry, whether or not it has become an order. */
export function stateOf(status: EnquiryStatus, order: DocumentSnapshot | undefined) {
  if (status === "approved" && order?.exists) {
    const stage = orderState(order.get("stage"));
    return { ...orderWords(stage), stage, needsAnswer: false };
  }
  return { ...enquiryStatuses[status], stage: null, needsAnswer: status === "quoted" || status === "needs-info" };
}

type Question = { id: string; text: string; askedAt: Timestamp; askedBy: string; answer: string | null; answeredAt: Timestamp | null; answeredBy: string | null };
/** What we asked the customer, oldest first. `answeredBy` is "customer", or the member of staff who wrote it down. */
export const readQuestions = (doc: DocumentSnapshot) =>
  ((doc.get("questions") as Question[] | undefined) ?? []).map((q) => ({ ...q, askedAt: when(q.askedAt), answeredAt: when(q.answeredAt) }));

/** Saves the answer to the question that is open now. Sent twice, it counts once. */
export function writeAnswer(t: Transaction, doc: DocumentSnapshot, id: string, answer: string, staff: { uid: string; name: string } | null) {
  const questions = (doc.get("questions") as Question[] | undefined) ?? [];
  const asked = questions.find((q) => q.id === id);
  if (!asked) return "not-found";
  if (asked.answer === answer) return "saved";
  if (doc.get("status") !== "needs-info" || asked !== questions.at(-1)) return "changed";
  const now = Timestamp.now();
  t.update(doc.ref, { status: "in-review", updatedAt: now, questions: questions.map((q) => (q.id === id ? { ...q, answer, answeredAt: now, answeredBy: staff?.name ?? "customer" } : q)) });
  record(t, staff ?? theCustomer, `${staff ? "Wrote down the customer's answer" : "Answered our question"} about ${doc.get("reference")}`, doc.id);
  return "saved";
}

export async function answerQuestion(customer: Customer, { enquiry, question, answer }: Reply) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(enquiries().doc(enquiry));
    if (!doc.exists || doc.get("customerUid") !== customer.uid) return "not-found";
    const fresh = doc.get("status") === "needs-info";
    const result = writeAnswer(t, doc, question, answer, null);
    if (result === "saved" && fresh) queue(t, "staff-info", aboutEnquiry(doc));
    return result;
  });
}

export async function listEnquiries(uid: string) {
  const found = await enquiries().where("customerUid", "==", uid).limit(100).get();
  if (found.empty) return [];
  const orderDocs = await database().getAll(...found.docs.map((doc) => orders().doc(doc.id)));
  return found.docs
    .map((doc, i) => ({
      id: doc.id,
      reference: doc.get("reference") as string,
      garment: garmentName(doc),
      garmentType: doc.get("garment.type") as string,
      sentAt: when(doc.get("createdAt")),
      state: stateOf(enquiryStatus(doc.get("status")), orderDocs[i]),
    }))
    .sort((a, b) => Number(b.state.needsAnswer) - Number(a.state.needsAnswer) || (b.sentAt ?? "").localeCompare(a.sentAt ?? ""));
}
export type EnquirySummary = Awaited<ReturnType<typeof listEnquiries>>[number];

/** The customer's own answers, in words. */
export function describe(doc: DocumentSnapshot): [string, string][] {
  const e = doc.data() as Enquiry;
  const m = e.measurement;
  const rows: [string, string | null | undefined][] = [
    ["For", label(wearers, e.garment.wearer)],
    ["Fabric", label(fabrics, e.fabric.source)],
    ["About the fabric", e.fabric.note],
    ["Occasion", e.occasion.other || label(occasions, e.occasion.type)],
    ["Fit", label(fits, e.design.fit)],
    ["Your design", e.design.notes],
    ["Measuring", label(methods, m.method)],
    ...(m.method === "appointment"
      ? ([
          ["Day asked for", m.preferredDate && `${formatDay(m.preferredDate)}, ${label(dayTimes, m.preferredTime).toLowerCase()}`],
          ["Your location", m.where],
          ["Whom to call", m.contact && `${m.contact.name}, ${m.contact.phone}`],
        ] as [string, string | undefined][])
      : []),
    ...((Object.entries(m.values ?? {}) as [MeasureId, number][]).map(([id, value]) => [measures[id]?.label ?? id, `${value} ${label(units, m.unit).toLowerCase()}`] as [string, string])),
    ["About the measurements", m.note],
    ["Deliver to", [e.delivery.line1, e.delivery.line2, e.delivery.city, e.delivery.state, e.delivery.pincode].filter(Boolean).join(", ")],
    ["Delivery area", label(regions, e.delivery.region)],
    ["Needed by", e.delivery.neededBy && formatDay(e.delivery.neededBy)],
    ["Budget", e.delivery.budgetInRupees ? formatRupees(e.delivery.budgetInRupees) : null],
    ["Your instructions", e.instructions],
  ];
  return rows.filter((row): row is [string, string] => Boolean(row[1]));
}

function deliverTo(doc: DocumentSnapshot) {
  const { customer, delivery: d } = doc.data() as Enquiry;
  // Enquiries sent before the form asked for a full address have only the city
  return { name: customer.name, phone: customer.phone, line1: d.line1 ?? "", line2: d.line2 ?? "", city: d.city, state: d.state ?? "", pincode: d.pincode ?? "" };
}

export const formatRupees = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }).format(amount);
export const formatDay = (value: string) =>
  new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric",
  });

export function readQuotation(doc: DocumentSnapshot) {
  const parsed = quotationShape.safeParse(doc.data());
  if (parsed.success) return parsed.data;
  console.error("Quotation not shown because it is incomplete:", parsed.error.issues[0]?.message);
  return null;
}
export const isExpired = (quotation: Quotation) => quotation.validUntil < todayInIndia();

export function orderProgress(order: DocumentSnapshot) {
  const stage = orderState(order.get("stage"));
  const history = ((order.get("history") as { stage?: unknown; at?: unknown }[] | undefined) ?? []).map((h) => [h.stage, when(h.at)] as const);
  const at = new Map(history);
  const reached = isStage(stage) ? stageIds.indexOf(stage) : -1;
  return {
    stage,
    expectedBy: order.get("expectedBy") as string,
    steps: stageIds.map((id, i) => ({ id, done: i <= reached, at: i <= reached ? (at.get(id) ?? null) : null })),
  };
}
/** The history to keep when an order moves to a stage: earlier steps stay, later ones go. */
export function moveTo(doc: DocumentSnapshot, stage: OrderState) {
  const history = (doc.get("history") as { stage: string; at: Timestamp }[] | undefined) ?? [];
  const target = isStage(stage) ? stageIds.indexOf(stage) : -1;
  const kept = history.filter((h) => !isStage(h.stage as OrderState) || stage === "cancelled" || stageIds.indexOf(h.stage as OrderStage) <= target);
  const now = Timestamp.now();
  return { stage, history: kept.some((h) => h.stage === stage) ? kept : [...kept, { stage, at: now }], updatedAt: now };
}

/** The balance is paid before an outfit leaves, unless someone with money access has let it go. */
export const owesBalance = (order: DocumentSnapshot) =>
  ((order.get("paid") as number | undefined) ?? 0) < (order.get("total") as number) && !order.get("balanceReleased");

/** What the customer can pay now: the rest of the advance first, then the rest of the price. */
export function dueNow(order: DocumentSnapshot) {
  const stage = orderState(order.get("stage"));
  if (stage === "cancelled") return null;
  const paid = (order.get("paid") as number | undefined) ?? 0;
  const advance = stage === "awaiting-advance";
  // Whole rupees, rounded up, because a refund can leave some paise over
  const amount = Math.ceil(((order.get(advance ? "advance" : "total") as number) ?? 0) - paid);
  return amount > 0 ? { amount, part: advance ? ("advance" as const) : ("balance" as const) } : null;
}

/** A booked parcel once the courier has it. Trouble is told in general words here; staff see the courier's own. */
function parcelFor(order: DocumentSnapshot) {
  const parcel = order.get("parcel") as { state?: string; awb?: string; status?: number } | undefined;
  const meaning = parcel?.status ? parcelStatuses[parcel.status] : undefined;
  if (parcel?.state !== "booked" || !parcel.awb || !meaning?.moves) return null;
  return { status: meaning.problem ? "Held up. We are looking into it" : meaning.label, link: trackingPage(parcel.awb) };
}

/** How a finished outfit was sent, as staff recorded it. */
export type Delivery = { method: keyof typeof deliveryMethods; courier: string | null; tracking: string | null };
export type OrderProgress = ReturnType<typeof orderProgress>;

export async function getEnquiry(uid: string, id: string) {
  if (!/^[\w-]{1,64}$/.test(id)) return null;
  const doc = await enquiries().doc(id).get();
  if (!doc.exists || doc.get("customerUid") !== uid) return null;
  const [quotes, order, money] = await Promise.all([doc.ref.collection("quotations").get(), orders().doc(id).get(), moneyFor(id)]);
  const status = enquiryStatus(doc.get("status"));
  const quotations = quotes.docs
    .flatMap((q) => {
      const quotation = readQuotation(q);
      if (!quotation) return [];
      const { number, status, items, total, advance, expectedBy, validUntil, message } = quotation;
      return [{
        id: q.id, number, status, items, total, advance, expectedBy, validUntil, message,
        note: (q.get("response.note") as string | undefined) || null,
        answeredAt: when(q.get("response.at")),
        open: status === "sent" && doc.get("quotationId") === q.id && doc.get("status") === "quoted",
        expired: isExpired(quotation),
      }];
    })
    .sort((a, b) => b.number - a.number);
  return {
    id,
    reference: doc.get("reference") as string,
    garment: garmentName(doc),
    choices: {
      garment: doc.get("garment.type") as string,
      fabric: doc.get("fabric.source") as string,
      occasion: doc.get("occasion.type") as string,
    },
    sentAt: when(doc.get("createdAt")),
    state: stateOf(status, order),
    whatsapp: doc.get("consent.whatsapp") === true,
    details: describe(doc),
    /** Where they asked for it to be sent, to start the address with when they approve. */
    deliverTo: deliverTo(doc),
    pictures: ((doc.get("pictures") as unknown[] | undefined) ?? []).length,
    /** Without the name of whoever asked or wrote it down. */
    questions: readQuestions(doc).map(({ id: key, text, answer, askedAt }, i, all) => ({ id: key, text, answer, askedAt, open: status === "needs-info" && i === all.length - 1 })),
    quotations,
    order: order.exists
      ? {
          ...orderProgress(order),
          total: order.get("total") as number,
          advance: order.get("advance") as number,
          paid: (order.get("paid") as number | undefined) ?? 0,
          address: order.get("address") as Address,
          delivery: (order.get("delivery") as Delivery | undefined) ?? null,
          due: dueNow(order),
          payments: money,
          /** The bank has agreed to a payment, but the money is not here yet. */
          checking: order.get("checkout.waiting") === true,
          owesBalance: orderState(order.get("stage")) === "ready" && owesBalance(order),
          parcel: parcelFor(order),
        }
      : null,
  };
}
export type EnquiryView = NonNullable<Awaited<ReturnType<typeof getEnquiry>>>;
export type QuotationView = EnquiryView["quotations"][number];

/** A link to one of the customer's own pictures that works for two minutes. */
export async function pictureLink(uid: string, id: string, index: number) {
  if (!/^[\w-]{1,64}$/.test(id) || !Number.isInteger(index)) return null;
  const doc = await enquiries().doc(id).get();
  if (!doc.exists || doc.get("customerUid") !== uid) return null;
  const picture = (doc.get("pictures") as { publicId: string; format: string }[] | undefined)?.[index];
  return picture
    ? cloudinary.utils.private_download_url(picture.publicId, picture.format, {
        type: "authenticated", resource_type: "image", expires_at: Math.floor(Date.now() / 1000) + 120,
      })
    : null;
}

export type AnswerResult = "saved" | "not-found" | "unverified" | "changed" | "expired";

/**
 * Records the customer's answer. Everything is read again inside a transaction:
 * the quotation must still be the current one, unanswered, in date, and at the
 * price the customer saw. Approving creates the order, once.
 */
export async function answerQuotation(customer: Customer, answer: Answer): Promise<AnswerResult> {
  const enquiryRef = enquiries().doc(answer.enquiry);
  const quotationRef = enquiryRef.collection("quotations").doc(answer.quotation);
  const orderRef = orders().doc(answer.enquiry);

  return database().runTransaction(async (t: Transaction): Promise<AnswerResult> => {
    const [enquiry, doc] = await t.getAll(enquiryRef, quotationRef);
    if (!enquiry?.exists || enquiry.get("customerUid") !== customer.uid || !doc?.exists) return "not-found";
    const quotation = readQuotation(doc);
    if (!quotation) return "not-found";

    const outcome = { approve: "approved", changes: "changes-requested", decline: "declined" }[answer.answer] as EnquiryStatus;
    // The same answer sent twice, for example after a lost connection
    if (quotation.status === outcome && enquiry.get("quotationId") === doc.id && enquiry.get("status") === outcome) return "saved";
    if (quotation.status !== "sent" || enquiry.get("status") !== "quoted" || enquiry.get("quotationId") !== doc.id) return "changed";
    if (answer.answer === "approve") {
      if (!customer.emailVerified) return "unverified";
      if (answer.total !== quotation.total) return "changed";
      if (isExpired(quotation)) return "expired";
    }

    const now = Timestamp.now();
    t.update(quotationRef, {
      status: outcome,
      response: { note: answer.answer === "approve" ? null : answer.note || null, at: now, by: customer.uid },
    });
    t.update(enquiryRef, { status: outcome, updatedAt: now, ...(answer.answer === "approve" && { quotationDraft: FieldValue.delete() }) });
    const did = { approve: `Approved quotation ${quotation.number}, ${formatRupees(quotation.total)},`, changes: `Asked for changes to quotation ${quotation.number}`, decline: `Declined quotation ${quotation.number}` }[answer.answer];
    record(t, theCustomer, `${did} for ${enquiry.get("reference")}`, enquiry.id);

    queue(t, "staff-answer", aboutEnquiry(enquiry), { answer: { approve: "approved", changes: "sent back with changes", decline: "declined" }[answer.answer] });
    if (answer.answer === "approve") {
      const stage: OrderState = quotation.advance > 0 ? "awaiting-advance" : "confirmed";
      t.create(orderRef, {
        reference: enquiry.get("reference"),
        customerUid: customer.uid,
        contact: enquiry.get("customer"),
        garment: enquiry.get("garment"),
        quotationId: doc.id,
        items: quotation.items,
        total: quotation.total,
        advance: quotation.advance,
        /** Changed only when a payment has really been received. */
        paid: 0,
        expectedBy: quotation.expectedBy,
        address: answer.address,
        whatsapp: enquiry.get("consent.whatsapp") === true,
        agreed: { terms: terms.effectiveFrom ?? "draft", privacy: privacy.effectiveFrom ?? "draft", at: now },
        stage,
        history: [{ stage, at: now }],
        createdAt: now,
        updatedAt: now,
      });
      t.set(database().collection("customers").doc(customer.uid), { address: answer.address, updatedAt: now }, { merge: true });
      queue(t, "quotation-approved", aboutEnquiry(enquiry), { advance: quotation.advance > 0 ? formatRupees(quotation.advance) : null, date: formatDay(quotation.expectedBy) });
    }
    return "saved";
  });
}

async function findByReference(reference: string, phone: string) {
  const found = await enquiries().where("reference", "==", reference).limit(1).get();
  const doc = found.docs[0];
  return doc?.get("customer.phone") === phone ? doc : null;
}

/** Adds an enquiry sent as a guest to an account. Needs its reference and the mobile number on it. */
export async function claimEnquiry(uid: string, reference: string, phone: string) {
  const found = await findByReference(reference, phone);
  if (!found) return null;
  return database().runTransaction(async (t) => {
    const [doc, appointment, order] = await t.getAll(found.ref, appointments().doc(found.id), orders().doc(found.id));
    const owner = doc?.get("customerUid") as string | null | undefined;
    if (owner === uid) return found.id;
    if (!doc?.exists || owner) return null;
    const records = await t.get(measurementRecords().where("enquiryId", "==", found.id));
    const change = { customerUid: uid, updatedAt: FieldValue.serverTimestamp() };
    t.update(found.ref, change);
    if (appointment?.exists) t.update(appointment.ref, change);
    if (order?.exists) t.update(order.ref, change);
    for (const record of records.docs) t.update(record.ref, { customerUid: uid });
    return found.id;
  });
}

/** Progress for anyone holding the reference and the mobile number. No names, prices or addresses. */
export async function trackOrder(reference: string, phone: string) {
  const doc = await findByReference(reference, phone);
  if (!doc) return null;
  const order = await orders().doc(doc.id).get();
  const status = enquiryStatus(doc.get("status"));
  const { label, text, needsAnswer } = stateOf(status, order);
  return {
    reference,
    garment: garmentLabel(doc.get("garment.type")),
    garmentType: doc.get("garment.type") as string,
    label,
    text,
    /** What to sign in for. The question itself may be personal, so it is not shown here. */
    needsAnswer: needsAnswer ? (status === "needs-info" ? ("question" as const) : ("quotation" as const)) : null,
    order: order.exists ? orderProgress(order) : null,
  };
}
export type Tracking = NonNullable<Awaited<ReturnType<typeof trackOrder>>>;

export async function listAppointments(uid: string) {
  const found = await appointments().where("customerUid", "==", uid).limit(100).get();
  return found.docs
    .map((doc) => {
      const status = doc.get("status") as keyof typeof appointmentStatuses;
      const confirmed = doc.get("confirmed") as { date?: string; time?: string; place?: string } | null;
      return {
        id: doc.id,
        purpose: label(appointmentPurposes, doc.get("purpose")),
        reference: (doc.get("reference") as string | undefined) ?? null,
        date: confirmed?.date ?? (doc.get("preferredDate") as string),
        time: confirmed?.time ?? label(dayTimes, doc.get("preferredTime")),
        place: confirmed?.place ?? null,
        note: (doc.get("note") as string | null) ?? null,
        status: label(appointmentStatuses, status),
        confirmed: status === "confirmed",
        canCancel: status === "requested" || status === "confirmed",
      };
    })
    .sort((a, b) => Number(b.canCancel) - Number(a.canCancel) || a.date.localeCompare(b.date));
}
export type AppointmentView = Awaited<ReturnType<typeof listAppointments>>[number];

const MAX_OPEN_REQUESTS = 3;

/** Saves a request. It is not a booking until staff confirm it. */
export async function requestAppointment(
  customer: Customer,
  request: { purpose: string; date: string; time: string; where: string; phone: string; note: string },
) {
  return database().runTransaction(async (t) => {
    const open = await t.get(appointments().where("customerUid", "==", customer.uid));
    if (open.docs.filter((doc) => doc.get("status") === "requested").length >= MAX_OPEN_REQUESTS) return false;
    const visit = appointments().doc();
    queue(t, "staff-visit", { kind: "visit", id: visit.id, reference: null, garment: "", uid: customer.uid, email: null, whatsapp: false }, { purpose: label(appointmentPurposes, request.purpose), date: formatDay(request.date) });
    t.create(visit, {
      customerUid: customer.uid,
      enquiryId: null,
      reference: null,
      customer: { name: customer.name, phone: request.phone },
      purpose: request.purpose,
      preferredDate: request.date,
      preferredTime: request.time,
      where: request.where || null,
      note: request.note || null,
      status: "requested",
      confirmed: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return true;
  });
}

export async function cancelAppointment(uid: string, id: string) {
  const ref = appointments().doc(id);
  return database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    if (!doc.exists || doc.get("customerUid") !== uid) return false;
    if (doc.get("status") === "cancelled") return true;
    if (doc.get("status") !== "requested" && doc.get("status") !== "confirmed") return false;
    t.update(ref, { status: "cancelled", cancelledBy: "customer", updatedAt: FieldValue.serverTimestamp() });
    queue(t, "staff-visit-off", aboutVisit(doc), { date: formatDay((doc.get("confirmed.date") as string | undefined) ?? (doc.get("preferredDate") as string)) });
    return true;
  });
}

/** Turns WhatsApp updates on or off. The enquiry holds the choice; the order keeps a copy. */
export async function setWhatsApp(id: string, on: boolean, mayChange: (enquiry: DocumentSnapshot, t: Transaction) => boolean) {
  return database().runTransaction(async (t) => {
    const [enquiry, order] = await t.getAll(enquiries().doc(id), orders().doc(id));
    if (!enquiry?.exists || !mayChange(enquiry, t)) return false;
    t.update(enquiry.ref, { "consent.whatsapp": on, "consent.whatsappChangedAt": FieldValue.serverTimestamp() });
    if (order?.exists) t.update(order.ref, { whatsapp: on });
    return true;
  });
}

export async function saveProfile(uid: string, { agreed, ...profile }: { name: string; phone: string | null; agreed?: true }) {
  const consent = agreed && { consent: { privacy: true, policy: privacy.effectiveFrom ?? "draft" } };
  await database().collection("customers").doc(uid).set({ ...profile, ...consent, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}
