import "server-only";
import { Timestamp, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import { measures, type MeasureId, type MeasureValues } from "@/lib/enquiry/measurements";
import { garmentLabel, units, wearers, type Unit } from "@/lib/enquiry/options";
import { database } from "./services";

/**
 * One record each time somebody is measured. A record is never changed: a
 * correction adds a new one, so it stays clear who wrote which figure and when.
 * Enquiries keep a copy of the figures that belong to them.
 */
export const measurementRecords = () => database().collection("measurements");

type MeasurementRecord = {
  customerUid: string | null;
  enquiryId: string;
  reference: string;
  garment: { type: string; other: string | null; wearer: string };
  unit: Unit;
  values: MeasureValues;
  /** The customer's own remark, or a staff note. Staff notes are never shown to customers. */
  note: string | null;
  source: "customer" | "afsaira";
  /** The member of staff. Null when the customer measured. */
  by: { uid: string; name: string } | null;
  createdAt: Timestamp;
};

export function addMeasurementRecord(t: Transaction, id: string | null, record: Omit<MeasurementRecord, "createdAt">) {
  if (!Object.keys(record.values).length) return;
  t.create(id ? measurementRecords().doc(id) : measurementRecords().doc(), { ...record, createdAt: Timestamp.now() });
}

export const inWords = (values: MeasureValues, unit: Unit) =>
  (Object.entries(values) as [MeasureId, number][]).map(([id, value]) => [measures[id]?.label ?? id, `${value} ${(units[unit] ?? "").toLowerCase()}`] as const);

const time = (doc: DocumentSnapshot) => (doc.get("createdAt") as Timestamp).toMillis();
/** Two records with the same group were taken for the same garment and wearer. */
const group = ({ garment }: MeasurementRecord) => [garment.type, garment.wearer, garment.other?.toLowerCase() ?? ""].join("|");

/** The customer's newest measurements for each garment and wearer. */
export async function listMeasurements(uid: string) {
  const found = await measurementRecords().where("customerUid", "==", uid).limit(300).get();
  const newest = new Map<string, DocumentSnapshot>();
  for (const doc of found.docs.sort((a, b) => time(b) - time(a))) {
    const key = group(doc.data() as MeasurementRecord);
    if (!newest.has(key)) newest.set(key, doc);
  }
  return [...newest.values()].map((doc) => {
    const { garment, unit, values, note, source, enquiryId, createdAt } = doc.data() as MeasurementRecord;
    return {
      id: doc.id,
      garment: garment.type,
      name: garment.other || garmentLabel(garment.type),
      wearer: garment.wearer as keyof typeof wearers,
      unit, values, enquiryId,
      note: source === "customer" ? note : null,
      byUs: source === "afsaira",
      at: createdAt.toDate().toISOString(),
    };
  });
}
export type SavedMeasurements = Awaited<ReturnType<typeof listMeasurements>>[number];

/** Deletes a customer's records for one garment and wearer. Enquiries keep their own copy, because we cut from it. */
export async function deleteMeasurements(uid: string, id: string) {
  return database().runTransaction(async (t) => {
    const found = await t.get(measurementRecords().where("customerUid", "==", uid));
    const chosen = found.docs.find((doc) => doc.id === id);
    if (!chosen) return false;
    const key = group(chosen.data() as MeasurementRecord);
    for (const doc of found.docs) if (group(doc.data() as MeasurementRecord) === key) t.delete(doc.ref);
    return true;
  });
}

/** One record in words, for staff. */
export function readMeasurement(doc: DocumentSnapshot) {
  const { garment, unit, values, note, source, by, enquiryId, reference, createdAt } = doc.data() as MeasurementRecord;
  return {
    id: doc.id, enquiryId, reference, garmentType: garment.type, garment: garment.other || garmentLabel(garment.type), wearer: garment.wearer as keyof typeof wearers,
    words: inWords(values, unit), note, byUs: source === "afsaira", by: by?.name ?? "the customer", at: createdAt.toDate().toISOString(),
  };
}

/** Every figure AFSAIRA wrote down for an enquiry, newest first. For staff. */
export async function measurementHistory(enquiryId: string) {
  const found = await measurementRecords().where("enquiryId", "==", enquiryId).limit(50).get();
  return found.docs
    .filter((doc) => doc.get("source") === "afsaira")
    .sort((a, b) => time(b) - time(a))
    .map(readMeasurement);
}
