import { Timestamp, type DocumentReference, type DocumentSnapshot } from "firebase-admin/firestore";
import { randomUUID } from "node:crypto";
import { after } from "../../http/context";
import { isStaffEvent, type MessageEvent, type Vars } from "@/shared/content/messages";
import { garmentLabel } from "@/shared/enquiry/options";
import { writeAlert } from "../alerts";
import { channels, database } from "../services";
import { sendDue } from "./send";

/** Who and what a message is about. The name, number and email are looked up only when it is sent. */
export type About = {
  kind: "enquiry" | "visit" | "shop" | "customer" | "question"; id: string; reference: string | null; garment: string;
  uid: string | null; email: string | null; whatsapp: boolean;
};

const garment = (doc: DocumentSnapshot) => (doc.get("garment.other") as string | null) || garmentLabel(doc.get("garment.type"));
const uid = (doc: DocumentSnapshot) => (doc.get("customerUid") as string | null | undefined) ?? null;

export const aboutEnquiry = (doc: DocumentSnapshot): About => ({
  kind: "enquiry", id: doc.id, reference: doc.get("reference") as string, garment: garment(doc), uid: uid(doc),
  email: (doc.get("customer.email") as string | null) ?? null, whatsapp: doc.get("consent.whatsapp") === true,
});
export const aboutOrder = (doc: DocumentSnapshot): About => ({
  kind: doc.get("kind") === "shop" ? "shop" : "enquiry", id: doc.id, reference: doc.get("reference") as string, garment: garment(doc), uid: uid(doc),
  email: (doc.get("contact.email") as string | null) ?? null, whatsapp: doc.get("whatsapp") === true,
});
export const aboutVisit = (doc: DocumentSnapshot, enquiry?: DocumentSnapshot): About =>
  enquiry?.exists
    ? aboutEnquiry(enquiry)
    : { kind: "visit", id: doc.id, reference: null, garment: "", uid: uid(doc), email: null, whatsapp: false };

const KEEP_DAYS = 90;
/** Works with a transaction and with a batch. */
type Writer = { create: (ref: DocumentReference, data: Record<string, unknown>) => unknown };

/**
 * Writes the messages for one event in the same step as the change they are
 * about: if the change is not saved, nobody is told that it was. They leave
 * straight after the reply. Anything that fails waits for the next try.
 * With a `key`, the same news cannot be written twice.
 */
export function queue(t: Writer, event: MessageEvent, about: About, vars: Omit<Vars, "name" | "garment" | "reference"> = {}, key?: string) {
  const ways = channels();
  const alert = isStaffEvent(event);
  const now = Timestamp.now();
  const add = (channel: "email" | "whatsapp" | "n8n", missing?: string) =>
    t.create(database().collection("messages").doc(key ? `${key}-${channel}` : randomUUID()), {
      event, channel, about: { kind: about.kind, id: about.id, uid: about.uid }, reference: about.reference, vars: { garment: about.garment, ...vars },
      status: missing ? "unset" : "waiting", ...(missing && { problem: missing }), tries: 0, round: 1, trying: false, since: now, nextAt: now, createdAt: now, expiresAt: Timestamp.fromMillis(now.toMillis() + KEEP_DAYS * 864e5),
    });
  if (alert) writeAlert(t, event, about, vars, key);
  if (ways.email && (alert ? ways.staff.length > 0 : about.uid || about.email)) add("email");
  // Kept and marked as not sent, so that nobody believes the customer was told
  else if (!alert && !ways.whatsapp && (about.uid || about.email)) add("email", "Not sent: email is not set up on the server yet.");
  // A template has fixed words, so it could not say that a payment was only a test
  if (ways.whatsapp && !alert && about.whatsapp && !vars.test) add("whatsapp");
  if (ways.n8n) add("n8n");
  after(() => sendDue());
}
