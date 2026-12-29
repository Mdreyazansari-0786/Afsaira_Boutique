import { Timestamp, type DocumentReference, type DocumentSnapshot } from "firebase-admin/firestore";
import { randomUUID } from "node:crypto";
import type { ActionData } from "@/shared/admin/shapes";
import { staffMessages, type StaffEvent, type Vars } from "@/shared/content/messages";
import type { Area } from "@/shared/admin/areas";
import type { Staff } from "./admin/staff";
import { adminPage } from "./messages/links";
import type { About } from "./messages/queue";
import { when } from "./orders";
import { database } from "./services";

/**
 * What staff find under Admin > Notifications. Written in the same step as the
 * order or booking itself, whether or not email is set up, so nothing that a
 * customer sends can go unnoticed.
 */
const alerts = () => database().collection("alerts");
const KEEP_DAYS = 180;

const areaOf: Record<StaffEvent, Area> = {
  "staff-enquiry": "enquiries", "staff-customer": "enquiries", "staff-answer": "enquiries", "staff-info": "enquiries", "staff-visit": "enquiries", "staff-visit-answer": "enquiries", "staff-visit-off": "enquiries", "staff-reply": "enquiries",
  "staff-order": "orders", "staff-parcel": "orders", "staff-payment": "money", "staff-refund": "money",
};

type Writer = { create: (ref: DocumentReference, data: Record<string, unknown>) => unknown };
export function writeAlert(t: Writer, event: StaffEvent, about: About, vars: Omit<Vars, "name" | "garment" | "reference">, key?: string) {
  const now = Timestamp.now();
  const words = { name: "", garment: about.garment, reference: about.reference ?? "", ...vars };
  t.create(alerts().doc(key ?? randomUUID()), {
    event, area: areaOf[event], title: `${vars.test ? "[Test] " : ""}${staffMessages[event].subject(words)}`, text: staffMessages[event].text(words).filter(Boolean).join(" "),
    about: { kind: about.kind, id: about.id }, reference: about.reference, seen: false, seenBy: null, createdAt: now, expiresAt: Timestamp.fromMillis(now.toMillis() + KEEP_DAYS * 864e5),
  });
}

const row = (doc: DocumentSnapshot) => ({
  id: doc.id, title: doc.get("title") as string, text: doc.get("text") as string, reference: (doc.get("reference") as string | null) ?? null,
  href: adminPage(doc.get("about.kind"), doc.get("about.id"), doc.get("event")), seen: doc.get("seen") === true, seenBy: (doc.get("seenBy") as string | null) ?? null, at: when(doc.get("createdAt")),
});
const concerns = (staff: Staff) => (doc: DocumentSnapshot) => staff.role === "owner" || staff.areas.includes(doc.get("area") as Area);

/** The latest, newest first. Filtered here, so that no extra database index is needed. */
export async function listAlerts(staff: Staff, unseenOnly: boolean) {
  const found = await alerts().orderBy("createdAt", "desc").limit(300).get();
  return found.docs.filter(concerns(staff)).filter((doc) => !unseenOnly || doc.get("seen") !== true).slice(0, 100).map(row);
}
export async function countAlerts(staff: Staff) {
  const waiting = alerts().where("seen", "==", false);
  return staff.role === "owner" ? (await waiting.count().get()).data().count : (await waiting.limit(300).get()).docs.filter(concerns(staff)).length;
}

export async function seeAlert(staff: Staff, { alert }: ActionData<"alert.seen">) {
  const seen = { seen: true, seenBy: staff.name };
  if (alert !== "all") {
    const doc = await alerts().doc(alert).get();
    if (!doc.exists || !concerns(staff)(doc)) return "not-found";
    await doc.ref.update(seen);
    return "saved";
  }
  const found = await alerts().where("seen", "==", false).limit(400).get();
  const batch = database().batch();
  found.docs.filter(concerns(staff)).forEach((doc) => batch.update(doc.ref, seen));
  await batch.commit();
  return "saved";
}
