// Invented customers and records for the tests and the local demo. Works only
// with the emulators and a "demo-" project, so it can never touch real data.
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { testTimes } from "./answers.mjs";

const projectId = process.env.GCLOUD_PROJECT ?? "demo-afsaira";
if (!projectId.startsWith("demo-") || !process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error("Sample data is only for the emulators. Use npm run demo or npm run test:backend.");
}
const app = initializeApp({ projectId });
export const db = getFirestore(app);
export const auth = getAuth(app);

/**
 * Opens the shop and the diary. Every test file writes the same settings, because
 * they run side by side on one database.
 */
export async function openForBusiness() {
  const save = (name, values) => db.doc(`settings/${name}`).set({ values });
  const hours = { open: true, days: [0, 1, 2, 3, 4, 5, 6], times: testTimes, atOnce: 20 };
  await Promise.all([
    save("booking", { store: hours, home: hours, notice: 24, daysAhead: 90, closed: [] }),
    save("areas", { areas: [{ name: "Delhi NCR", pins: ["110", "121", "122", "201"] }] }),
    save("store", { phone: null, whatsapp: null, email: null, address: "Sample Market, New Delhi 110001", hours: "Monday to Saturday, 11 to 7", instagram: null, map: null }),
    save("shop", { open: true, cod: true, codMost: 20000, deliveryFee: 100, freeFrom: 5000, everywhere: false }),
  ]);
}

/** A product as staff save it. The picture is one of the website's own files. */
export async function addProduct(id, { name = "Sample Kurti", published = true, sizes = ["S", "M"], colours = [], stock = { "S|": 3, "M|": 1 }, picture = "/images/afsaira-hero-poster.webp", pictures, ...rest } = {}) {
  await db.doc(`products/${id}`).set({
    name, slug: `${name.toLowerCase().replaceAll(" ", "-")}-${id.slice(0, 6)}`, text: "Soft cotton with a round neck.", description: null, fabric: null, care: null, garment: "kurti", categories: ["kurtis"],
    pictures: pictures ?? [{ id: "first", publicId: `afsaira/products/${id}`, url: picture, width: 1920, height: 1080, view: "front", colour: null, alt: null }],
    price: 2000, salePrice: null, sizes, colours, stock, featured: false, isNew: false, published, permission: true, position: Date.now(), createdAt: Timestamp.now(), by: "sample", ...rest,
  });
}

/** A date some days from now, as YYYY-MM-DD in India. */
export const inDays = (days) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + days * 864e5));
const ago = (days) => Timestamp.fromMillis(Date.now() - days * 864e5);

export async function addUser({ email, password = "sample-pass-1", emailVerified = true, name = "Asha Sample", phone = "+919876543210" }) {
  const { uid } = await auth.createUser({ email, password, emailVerified });
  await db.collection("customers").doc(uid).set({ name, phone, address: null, consent: { privacy: true, policy: "draft" }, createdAt: FieldValue.serverTimestamp() });
  return uid;
}

export async function addEnquiry(id, { customerUid = null, reference, status = "new", garment = "lehenga", fabric = "arrange", occasion = "wedding", phone = "+919876543210", days = 3, pictures = [], ...rest }) {
  await db.collection("enquiries").doc(id).set({
    reference, status, customerUid, source: "website",
    customer: { name: "Asha Sample", phone, email: null },
    garment: { type: garment, other: null, wearer: "woman" },
    fabric: { source: fabric, note: "Deep red, with gold thread" },
    occasion: { type: occasion, other: null },
    measurement: { method: "online", unit: "in", values: { bust: 36, waist: 30, hip: 38 }, note: null },
    design: { fit: "regular", notes: "A round neck, elbow sleeves and a light border." },
    delivery: { region: "delhi-ncr", line1: "12 Sample Street", line2: "", city: "Delhi", state: "Delhi", pincode: "110001", neededBy: inDays(45), budgetInRupees: 25000 },
    instructions: null,
    consent: { privacy: true, enquiryNotOrder: true, guardian: null, policy: "draft" },
    pictures, createdAt: ago(days), updatedAt: ago(days), ...rest,
  });
}

/** Saves a quotation as staff do from the admin dashboard, and makes it the current one. */
export async function addQuotation(enquiry, id, change = {}) {
  const ref = db.collection("enquiries").doc(enquiry);
  await ref.collection("quotations").doc(id).set({
    number: 1, status: "sent",
    items: [{ label: "Raw silk, 5 metres", amount: 9500 }, { label: "Zari border and handwork", amount: 6000 }, { label: "Stitching and lining", amount: 5500 }],
    total: 21000, advance: 8000, expectedBy: inDays(30), validUntil: inDays(10),
    message: "We suggest a raw silk that holds its shape, with a narrow zari border.",
    response: null, sentAt: FieldValue.serverTimestamp(), ...change,
  });
  if ((change.status ?? "sent") === "sent") await ref.update({ status: "quoted", quotationId: id });
}

export async function addOrder(id, { customerUid, reference, stage = "stitching", garment = "suit", ...rest }) {
  const stages = ["confirmed", "cutting", "stitching", "finishing", "quality-check", "ready", "dispatched", "delivered"];
  const reached = stages.slice(0, stages.indexOf(stage) + 1);
  await db.collection("orders").doc(id).set({
    reference, customerUid, stage, quotationId: "q1", total: 21000, advance: 8000, paid: 8000, expectedBy: inDays(12),
    contact: { name: "Asha Sample", phone: "+919876543210", email: null }, garment: { type: garment, other: null, wearer: "woman" },
    address: { name: "Asha Sample", phone: "+919876543210", line1: "12 Sample Street", line2: "", city: "Delhi", state: "Delhi", pincode: "110001" },
    history: reached.map((s, i) => ({ stage: s, at: ago((reached.length - i) * 3) })),
    createdAt: ago(20), updatedAt: ago(3), ...rest,
  });
}

/** What staff send when an outfit passes the quality check. */
export const passes = (order) => ({ order, result: "pass", checks: { measurements: true, design: true, seams: true, finish: true }, note: "", backTo: "" });

export const addStaff = (uid, { role = "staff", areas = [], name = "Sample Staff", email = "staff@example.com" } = {}) =>
  db.collection("staff").doc(uid).set({ name, email, role, areas, addedBy: "sample", updatedAt: FieldValue.serverTimestamp() });

export const addPayment = (order, reference, { amount = 8000, method = "upi", days = 20 } = {}) =>
  db.collection("payments").add({
    order, reference, name: "Asha Sample", kind: "received", amount, method, paidOn: inDays(-days), note: null, by: "Sample Owner", byUid: "sample", voided: null, createdAt: ago(days),
  });

export const addMeasurements = (enquiryId, { customerUid, reference, garment = "lehenga", wearer = "woman", values, note = null, by = null, days = 3 }) =>
  db.collection("measurements").add({
    customerUid, enquiryId, reference, garment: { type: garment, other: null, wearer }, unit: "in", values, note,
    source: by ? "afsaira" : "customer", by, createdAt: ago(days),
  });
