import { createHash, randomInt } from "node:crypto";
import { FieldValue, Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { policyDates } from "@/shared/policy-dates";
import type { Booking } from "@/shared/booking/schema";
import { clock, isOffered } from "@/shared/booking/slots";
import { garmentLabel } from "@/shared/enquiry/options";
import { areaOf } from "@/shared/settings";
import { formatDay } from "@/shared/format";
import { appointments, lookAtSlot } from "./bookings";
import { queue, type About } from "./messages/queue";
import { withinLimits } from "./rate-limit";
import { database } from "./services";
import { findIdea } from "./showcase";
import { readSettings } from "./site-settings";
import { claimUploads, missingUploads, uploadRefs } from "./uploads";

/** No letters or digits that are easily mixed up when read out on the phone. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
export const newReference = () => `AF-${Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/** Exactly the same answers count as the same enquiry for this long. */
const SAME_FOR_HOURS = 24;
const fingerprint = (enquiry: Booking, pictures: string[]) =>
  createHash("sha256").update(JSON.stringify([enquiry, [...pictures].sort()])).digest("hex");

type Outcome =
  | { status: "saved" | "already-saved"; reference: string; customerUid: string | null }
  | { status: "too-many" } | { status: "slot-taken" } | { status: "outside-area" }
  | { status: "missing-pictures"; pictures: string[] };

/**
 * Saves a booking once, with everything that belongs to it, or not at all: the
 * enquiry that a quotation can follow, the appointment, and the time it holds.
 * `id` comes from the browser and stays the same when it tries again after a
 * lost connection. If the page was reloaded in between, the id is new, but the
 * answers are the same. Either way a repeat never makes a second enquiry.
 */
export async function saveBooking(id: string, { booking: enquiry, idea, pictures }: { booking: Booking; idea: string | null; pictures: string[] }, address: string, customerUid: string | null, permit: string | null): Promise<Outcome> {
  const db = database();
  const doc = db.collection("enquiries").doc(id);
  const key = db.collection("enquiryKeys").doc(fingerprint(enquiry, pictures));
  const already = (saved: DocumentSnapshot): Outcome => ({ status: "already-saved", reference: saved.get("reference"), customerUid: saved.get("customerUid") });
  /** The enquiry saved with these answers a moment ago, if there is one. */
  const twin = (found: DocumentSnapshot | undefined) =>
    found?.exists && (found.get("expiresAt") as Timestamp).toMillis() > Date.now() ? db.collection("enquiries").doc(found.get("enquiryId") as string) : null;

  const [earlier, sameAnswers] = await db.getAll(doc, key);
  if (earlier?.exists) return already(earlier);
  const other = await twin(sameAnswers)?.get();
  if (other?.exists) return already(other);
  if (!(await withinLimits("enquiry", address, 5, 120)) || !(await withinLimits("enquiry-mobile", enquiry.customer.phone, 6, 2000, 24))) return { status: "too-many" };
  const [hours, { areas }, chosen] = await Promise.all([readSettings("booking"), readSettings("areas"), idea ? findIdea(idea) : null]);
  const { visit } = enquiry;
  if (!isOffered(hours, visit.type, visit.date, visit.time)) return { status: "slot-taken" };
  const area = enquiry.address ? areaOf(areas, enquiry.address.pincode) : null;
  if (enquiry.address && !area) return { status: "outside-area" };
  const reference = newReference();

  return db.runTransaction(async (t): Promise<Outcome> => {
    const [saved, same, ...uploads] = await t.getAll(doc, key, ...uploadRefs(pictures));
    // Two copies of the same request can race: keep the one that won
    if (saved?.exists) return already(saved);
    const first = twin(same);
    const winner = first && (await t.get(first));
    if (winner?.exists) return already(winner);
    const missing = missingUploads(uploads, permit);
    if (missing.length) return { status: "missing-pictures", pictures: missing };
    const slot = await lookAtSlot(t, visit);
    if (!slot.isFree(id, hours[visit.type].atOnce)) return { status: "slot-taken" };

    const now = { createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() };
    slot.hold(id);
    const { address: home, ...answers } = enquiry;
    t.create(doc, {
      ...answers,
      design: { ...enquiry.design, idea: chosen },
      ...(home && { delivery: { ...home, state: "", region: area } }),
      /** Which privacy policy was shown when consent was given. */
      consent: { ...enquiry.consent, policy: policyDates.privacy ?? "draft" },
      reference,
      /** An enquiry, never an order. An order exists only after a quotation is approved. */
      status: "new",
      source: "website",
      /** Null for a guest, until they add the enquiry to an account. */
      customerUid,
      pictures: claimUploads(t, uploads, id),
      ...now,
    });
    t.set(key, { enquiryId: id, expiresAt: Timestamp.fromMillis(Date.now() + SAME_FOR_HOURS * 3_600_000) });
    t.create(appointments().doc(id), {
      type: visit.type, customerUid, enquiryId: id, reference, customer: enquiry.customer, purpose: "stitching",
      preferredDate: visit.date, preferredTime: visit.time, slot: visit,
      where: home && [home.line1, home.line2, home.city, home.pincode].filter(Boolean).join(", "), area,
      note: enquiry.instructions, status: "requested", confirmed: null, ...now,
    });
    const about: About = {
      kind: "enquiry", id, reference, garment: enquiry.garment.other ?? garmentLabel(enquiry.garment.type), uid: customerUid,
      email: enquiry.customer.email, whatsapp: enquiry.consent.whatsapp,
    };
    const time = { date: formatDay(visit.date), time: clock(visit.time) };
    queue(t, "booking-received", about, time);
    queue(t, "staff-visit", about, { ...time, place: visit.type === "home" ? `At home, ${area}` : "At the store" });
    return { status: "saved", reference, customerUid };
  });
}
