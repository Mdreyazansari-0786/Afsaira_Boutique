import "server-only";
import { createHash, randomInt } from "node:crypto";
import { FieldValue, Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { privacy } from "@/content/policies";
import { garmentLabel } from "@/lib/enquiry/options";
import type { Enquiry } from "@/lib/enquiry/schema";
import { addMeasurementRecord } from "./measurements";
import { queue, type About } from "./messages/queue";
import { withinLimits } from "./rate-limit";
import { database } from "./services";
import { claimUploads, missingUploads, uploadRefs } from "./uploads";

/** No letters or digits that are easily mixed up when read out on the phone. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const newReference = () => `AF-${Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/** Exactly the same answers count as the same enquiry for this long. */
const SAME_FOR_HOURS = 24;
const fingerprint = (enquiry: Enquiry, pictures: string[]) =>
  createHash("sha256").update(JSON.stringify([enquiry, [...pictures].sort()])).digest("hex");

type Outcome =
  | { status: "saved" | "already-saved"; reference: string; customerUid: string | null }
  | { status: "too-many" }
  | { status: "missing-pictures"; pictures: string[] };

/**
 * Saves an enquiry once, with everything that belongs to it, or not at all.
 * `id` comes from the browser and stays the same when it tries again after a
 * lost connection. If the page was reloaded in between, the id is new, but the
 * answers are the same. Either way a repeat never makes a second enquiry.
 */
export async function saveEnquiry(id: string, enquiry: Enquiry, pictures: string[], address: string, customerUid: string | null, permit: string | null): Promise<Outcome> {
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

    const now = { createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() };
    t.create(doc, {
      ...enquiry,
      /** Which privacy policy was shown when consent was given. */
      consent: { ...enquiry.consent, policy: privacy.effectiveFrom ?? "draft" },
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
    // Their own figures also become a measurement record, to use again for the next outfit
    if (enquiry.measurement.values && enquiry.measurement.unit) {
      const { unit, values, note } = enquiry.measurement;
      addMeasurementRecord(t, `${id}-own`, { customerUid, enquiryId: id, reference, garment: enquiry.garment, unit, values, note: note ?? null, source: "customer", by: null });
    }
    // A request to be measured in person also joins the list of appointments
    const visit = enquiry.measurement;
    if (visit.method === "appointment") {
      t.create(db.collection("appointments").doc(id), {
        customerUid,
        enquiryId: id,
        reference,
        customer: visit.contact,
        purpose: "measurement",
        preferredDate: visit.preferredDate,
        preferredTime: visit.preferredTime,
        where: visit.where,
        note: null,
        status: "requested",
        confirmed: null,
        ...now,
      });
    }
    const about: About = {
      kind: "enquiry", id, reference, garment: enquiry.garment.other ?? garmentLabel(enquiry.garment.type), uid: customerUid,
      email: enquiry.customer.email, whatsapp: enquiry.consent.whatsapp,
    };
    queue(t, "enquiry-received", about);
    queue(t, "staff-enquiry", about);
    return { status: "saved", reference, customerUid };
  });
}
