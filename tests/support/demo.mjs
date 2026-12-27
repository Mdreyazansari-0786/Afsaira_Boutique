// npm run demo: the whole website on this computer with sample data. Nothing
// leaves the computer, and everything disappears when it stops.
import { spawn } from "node:child_process";
import { cloudinaryUrl, startCloudinary } from "./cloudinary.mjs";
import { cronSecret, serviceEnv, startServices } from "./services.mjs";
import { addEnquiry, addMeasurements, addOrder, addPayment, addQuotation, addStaff, addUser, inDays, db } from "./sample.mjs";

const uid = await addUser({ email: "asha@example.com" });
await addEnquiry("sample-lehenga", { customerUid: uid, reference: "AF-2345678", garment: "lehenga" });
await addQuotation("sample-lehenga", "q1");
await addEnquiry("sample-suit", { customerUid: uid, reference: "AF-3456789", garment: "suit", occasion: "festive", status: "approved", quotationId: "q1", days: 24 });
await addQuotation("sample-suit", "q1", { status: "approved" });
await addOrder("sample-suit", { customerUid: uid, reference: "AF-3456789" });
await addMeasurements("sample-lehenga", {
  customerUid: uid, reference: "AF-2345678", garment: "lehenga",
  values: { bust: 36, underbust: 31, waist: 30, shoulder: 14, sleeve: 11, blouseLength: 15, bottomWaist: 31, hip: 38, skirtLength: 41 },
});
await addMeasurements("sample-suit", {
  customerUid: uid, reference: "AF-3456789", garment: "suit", by: { uid: "demo", name: "Demo staff" }, days: 20,
  values: { bust: 36.5, waist: 30.5, hip: 38.5, shoulder: 14, sleeve: 17, topLength: 42, bottomWaist: 31, bottomLength: 38 },
});
await addEnquiry("sample-blouse", { customerUid: uid, reference: "AF-4567892", garment: "blouse", occasion: "party", fabric: "own", days: 1 });
await addEnquiry("sample-guest", { reference: "AF-5678923", garment: "gown", occasion: "party", days: 2 });
await db.collection("appointments").doc("sample-visit").set({
  customerUid: uid, enquiryId: null, reference: null, customer: { name: "Asha Sample", phone: "+919876543210" }, purpose: "fitting",
  preferredDate: inDays(6), preferredTime: "morning", note: null, status: "confirmed", confirmed: { date: inDays(7), time: "11:00 am", place: "Sample address" },
});

// Steps before a quotation: a question to answer, and a draft that only staff see
await addEnquiry("sample-question", {
  customerUid: uid, reference: "AF-9734567", garment: "palazzo", occasion: "festive", status: "needs-info", days: 5,
  questions: [{ id: "q1", text: "Which colour is your dupatta?", askedAt: new Date(Date.now() - 2 * 864e5), askedBy: "Sample Owner", answer: null, answeredAt: null, answeredBy: null }],
});
await addEnquiry("sample-draft", {
  customerUid: uid, reference: "AF-9734568", garment: "kurti", occasion: "festive", status: "in-review", days: 4,
  quotationDraft: { items: [{ label: "Georgette, 6 metres", amount: "5400" }, { label: "Stitching", amount: "" }], advance: "", expectedBy: "", validUntil: inDays(7), message: "", by: "Sample Owner", at: new Date(Date.now() - 864e5) },
});

// More orders at other stages, so the admin pages have something to show
const more = [
  ["sample-gown", "AF-6789234", "gown", "ready", 2, 21000, 60],
  ["sample-kurti", "AF-7892345", "kurti", "cutting", -2, 8000, 40],
  ["sample-festive", "AF-8923456", "lehenga", "awaiting-advance", 35, 0, 6],
  ["sample-check", "AF-9834567", "lehenga", "quality-check", 6, 8000, 28],
  ["sample-owing", "AF-9834568", "blouse", "ready", 4, 8000, 32],
  ["sample-first", "AF-9234567", "blouse", "delivered", -30, 21000, 75],
];
for (const [id, reference, garment, stage, due, paid, days] of more) {
  await addEnquiry(id, { customerUid: uid, reference, garment, status: "approved", quotationId: "q1", days });
  await addQuotation(id, "q1", { status: "approved" });
  await addOrder(id, { customerUid: uid, reference, garment, stage, paid, expectedBy: inDays(due), ...(stage === "delivered" && { delivery: { method: "courier", courier: "Sample Courier", tracking: "SAMPLE123" } }) });
  if (paid) await addPayment(id, reference, { amount: paid, days: Math.max(1, days - 5) });
}
await addPayment("sample-suit", "AF-3456789", { days: 18 });
await db.collection("appointments").doc("sample-request").set({
  customerUid: uid, enquiryId: "sample-blouse", reference: "AF-4567892", customer: { name: "Asha Sample", phone: "+919876543210" }, purpose: "measurement",
  preferredDate: inDays(3), preferredTime: "afternoon", note: "After 3 pm, please.", status: "requested", confirmed: null,
});
await addStaff(await addUser({ email: "owner@example.com", name: "Sample Owner" }), { role: "owner", name: "Sample Owner", email: "owner@example.com" });
await addStaff(await addUser({ email: "tailor@example.com", name: "Sample Tailor" }), { areas: ["orders"], name: "Sample Tailor", email: "tailor@example.com" });

const CLOUD = 3198;
await startCloudinary(CLOUD);
const SERVICES = 3197;
const world = await startServices(SERVICES);
console.log(`
  AFSAIRA demo, with sample data only

  Open       http://localhost:3000/login
  Password   sample-pass-1 for everyone

  Customer   asha@example.com
  Owner      owner@example.com   then open http://localhost:3000/admin
  Tailor     tailor@example.com  sees only orders

  Track an order, or add this one to the account:
  Reference  AF-5678923
  Mobile     9876543210

  Payments, messages and couriers use stand-ins on this computer: no money,
  message or parcel moves. Try "Pay" on the Lehenga that waits for its advance
  (AF-8923456), or book a courier for the Gown as the owner.

  Emails are not really sent: they are printed here. Press Ctrl+C to stop.
`);
let shown = 0;
setInterval(() => {
  for (const mail of world.emails.slice(shown)) console.log(`\n  Email to ${mail.to.join(", ")}: ${mail.subject}\n${mail.text.replace(/^/gm, "    ")}`);
  shown = world.emails.length;
}, 1000);
// The job that a real host runs on a schedule
setInterval(() => fetch("http://localhost:3000/api/cron", { headers: { Authorization: `Bearer ${cronSecret}` } }).catch(() => {}), 60_000);
const site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", "3000"], {
  stdio: "inherit",
  env: {
    ...process.env, ENQUIRIES_OPEN: "true", ACCOUNTS_OPEN: "true", FIREBASE_PROJECT_ID: process.env.GCLOUD_PROJECT ?? "demo-afsaira",
    FIREBASE_WEB_API_KEY: "demo-key", FIREBASE_CLIENT_EMAIL: "", FIREBASE_PRIVATE_KEY: "", CLOUDINARY_URL: cloudinaryUrl(CLOUD), NEXT_PUBLIC_SITE_URL: "http://localhost:3000", ...serviceEnv(SERVICES),
  },
});
site.on("exit", (code) => process.exit(code ?? 0));
