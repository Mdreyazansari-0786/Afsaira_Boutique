// npm run demo: the whole website on this computer with sample data. Nothing
// leaves the computer, and everything disappears when it stops.
import { spawn } from "node:child_process";
import { cloudinaryUrl, startCloudinary } from "./cloudinary.mjs";
import { addEnquiry, addOrder, addQuotation, addUser, inDays, db } from "./sample.mjs";

const uid = await addUser({ email: "asha@example.com" });
await addEnquiry("sample-lehenga", { customerUid: uid, reference: "AF-2345678", garment: "lehenga" });
await addQuotation("sample-lehenga", "q1");
await addEnquiry("sample-suit", { customerUid: uid, reference: "AF-3456789", garment: "suit", occasion: "festive", status: "approved", quotationId: "q1", days: 24 });
await addQuotation("sample-suit", "q1", { status: "approved" });
await addOrder("sample-suit", { customerUid: uid, reference: "AF-3456789" });
await addEnquiry("sample-blouse", { customerUid: uid, reference: "AF-4567892", garment: "blouse", occasion: "party", fabric: "own", days: 1 });
await addEnquiry("sample-guest", { reference: "AF-5678923", garment: "gown", occasion: "party", days: 2 });
await db.collection("appointments").doc("sample-visit").set({
  customerUid: uid, enquiryId: null, reference: null, customer: { name: "Asha Sample", phone: "+919876543210" }, purpose: "fitting",
  preferredDate: inDays(6), preferredTime: "morning", note: null, status: "confirmed", confirmed: { date: inDays(7), time: "11:00 am", place: "Sample address" },
});

const CLOUD = 3198;
await startCloudinary(CLOUD);
console.log(`
  AFSAIRA demo, with sample data only

  Open       http://localhost:3000/login
  Email      asha@example.com
  Password   sample-pass-1

  Track an order, or add this one to the account:
  Reference  AF-5678923
  Mobile     9876543210

  Emails are not really sent: their links are printed here. Press Ctrl+C to stop.
`);
const site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", "3000"], {
  stdio: "inherit",
  env: {
    ...process.env, ENQUIRIES_OPEN: "true", ACCOUNTS_OPEN: "true", FIREBASE_PROJECT_ID: process.env.GCLOUD_PROJECT ?? "demo-afsaira",
    FIREBASE_WEB_API_KEY: "demo-key", FIREBASE_CLIENT_EMAIL: "", FIREBASE_PRIVATE_KEY: "", CLOUDINARY_URL: cloudinaryUrl(CLOUD), NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  },
});
site.on("exit", (code) => process.exit(code ?? 0));
