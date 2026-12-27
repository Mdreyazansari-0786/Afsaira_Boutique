import "server-only";
import { randomInt } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { privacy } from "@/content/policies";
import { garmentLabel } from "@/lib/enquiry/options";
import type { Enquiry } from "@/lib/enquiry/schema";
import { queue, type About } from "./messages/queue";
import { withinLimits } from "./rate-limit";
import { database } from "./services";
import { claimUploads, missingUploads, uploadRefs } from "./uploads";

/** No letters or digits that are easily mixed up when read out on the phone. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const newReference = () => `AF-${Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

type Outcome =
  | { status: "saved" | "already-saved"; reference: string }
  | { status: "too-many" }
  | { status: "missing-pictures"; pictures: string[] };

/**
 * Saves an enquiry once, with everything that belongs to it, or not at all.
 * `id` comes from the browser and stays the same when it tries again after a
 * lost connection, so a repeat never makes a second enquiry.
 */
export async function saveEnquiry(id: string, enquiry: Enquiry, pictures: string[], address: string, customerUid: string | null): Promise<Outcome> {
  const db = database();
  const doc = db.collection("enquiries").doc(id);
  const earlier = await doc.get();
  if (earlier.exists) return { status: "already-saved", reference: earlier.get("reference") };
  if (!(await withinLimits("enquiry", address, 5, 120))) return { status: "too-many" };
  const reference = newReference();

  return db.runTransaction(async (t): Promise<Outcome> => {
    const [saved, ...uploads] = await t.getAll(doc, ...uploadRefs(pictures));
    // Two copies of the same request can race: keep the one that won
    if (saved?.exists) return { status: "already-saved", reference: saved.get("reference") };
    const missing = missingUploads(uploads);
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
    return { status: "saved", reference };
  });
}
