// Accounts, quotations, orders, tracking and appointments, against the built
// website with the Auth and Firestore emulators. Run with: npm run test:backend
import { appointmentAnswers, enquiryBody, formAnswers } from "./support/answers.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { newReference, visit } from "./support/client.mjs";
import { cloudinaryUrl, startCloudinary } from "./support/cloudinary.mjs";
import { addEnquiry, addOrder, addQuotation, auth, db, inDays } from "./support/sample.mjs";
import { startSite } from "./support/site.mjs";

const PORT = 3189;
const CLOUD = 3188;
const site = `http://localhost:${PORT}`;
const services = {
  ENQUIRIES_OPEN: "true", ACCOUNTS_OPEN: "true", FIREBASE_PROJECT_ID: process.env.GCLOUD_PROJECT ?? "demo-afsaira",
  FIREBASE_WEB_API_KEY: "test-key", CLOUDINARY_URL: cloudinaryUrl(CLOUD),
};
const { call, idTokenFor, person } = visit(site);

let server;
let cloud;
before(async () => {
  cloud = await startCloudinary(CLOUD);
  server = await startSite(PORT, services);
});
after(() => {
  server?.removeAllListeners("exit");
  server?.kill();
  cloud?.server.close();
});

async function quoted(customerUid, change = {}) {
  const id = randomUUID();
  const reference = newReference();
  await addEnquiry(id, { customerUid, reference, staffNotes: "SECRET-STAFF-NOTE" });
  await addQuotation(id, "q1", { internalCost: "SECRET-COST", ...change });
  return { id, reference };
}
const address = { name: "Asha Sample", phone: "98765 43210", line1: "12 Sample Street", line2: "", city: "Delhi", state: "Delhi", pincode: "110001" };
const approve = (id, change = {}) => ({ answer: "approve", enquiry: id, quotation: "q1", total: 21000, address, agreed: true, ...change });
const status = async (id) => (await db.collection("enquiries").doc(id).get()).get("status");
const order = (id) => db.collection("orders").doc(id).get();

test("signing in gives a cookie that scripts cannot read", async () => {
  const a = await person();
  assert.match(a.raw, /HttpOnly/i);
  assert.match(a.raw, /Secure/i);
  assert.match(a.raw, /SameSite=lax/i);
  const page = await call("GET", "/account", undefined, a);
  assert.equal(page.status, 200);
  assert.match(page.text, /Hello, Asha/);
});

test("refuses forged, stale and foreign sign-ins", async () => {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const a = await person();
  const now = Math.floor(Date.now() / 1000);
  const project = services.FIREBASE_PROJECT_ID;
  const stale = `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: a.uid, user_id: a.uid, email: a.email, aud: project, iss: `https://securetoken.google.com/${project}`, iat: now - 1000, auth_time: now - 1000, exp: now + 2600 })}.`;
  assert.equal((await call("POST", "/api/session", { idToken: stale })).status, 401);
  assert.equal((await call("POST", "/api/session", { idToken: "x".repeat(200) })).status, 401);
  assert.equal((await call("POST", "/api/session", { idToken: await idTokenFor(a.email) }, { headers: { Origin: "https://evil.example" } })).status, 403);
  for (const cookie of [undefined, "afsaira-session=nonsense"]) {
    const page = await call("GET", "/account/details", undefined, { cookie });
    assert.equal(page.status, 307);
    assert.equal(page.headers.get("location"), "/login?next=%2Faccount%2Fdetails");
  }
});

test("a changed password or a blocked account ends the session", async () => {
  const a = await person();
  await new Promise((resolve) => setTimeout(resolve, 1100));
  await auth.revokeRefreshTokens(a.uid);
  assert.equal((await call("GET", "/account", undefined, a)).status, 307);
  const b = await person();
  await auth.updateUser(b.uid, { disabled: true });
  assert.equal((await call("GET", "/account", undefined, b)).status, 307);
});

test("signing out clears the cookie, and the sign-in page never leads elsewhere", async () => {
  const a = await person();
  const out = await call("DELETE", "/api/session", undefined, a);
  assert.match(out.headers.get("set-cookie"), /afsaira-session=;.*Max-Age=0/i);
  for (const next of ["https://evil.example", "//evil.example", "/\\evil.example"]) {
    const page = await call("GET", `/login?next=${encodeURIComponent(next)}`, undefined, a);
    assert.equal(page.headers.get("location"), "/account");
  }
});

test("nobody can see or answer another customer's enquiry", async () => {
  const [a, b] = [await person(), await person()];
  const { id } = await quoted(a.uid);
  await db.collection("enquiries").doc(id).update({ pictures: [{ publicId: "x/1", format: "jpg" }] });
  const page = await call("GET", `/account/enquiries/${id}`, undefined, a);
  assert.equal(page.status, 200);
  assert.match(page.text, /21,000/);
  assert.ok(!page.text.includes("SECRET"), "staff notes stay private");
  assert.ok(!(await call("GET", `/account/enquiries/${id}`, undefined, b)).text.includes("21,000"));
  assert.ok(!(await call("GET", "/account", undefined, b)).text.includes(id));
  assert.equal((await call("GET", `/api/account/pictures/${id}/0`, undefined, a)).status, 302);
  assert.equal((await call("GET", `/api/account/pictures/${id}/0`, undefined, b)).status, 404);
  assert.equal((await call("GET", `/api/account/pictures/${id}/0`)).status, 404);
  for (const body of [approve(id), { answer: "decline", enquiry: id, quotation: "q1", note: "" }]) {
    assert.equal((await call("POST", "/api/account/quotation", body, b)).status, 404);
    assert.equal((await call("POST", "/api/account/quotation", body)).status, 401);
  }
  assert.equal(await status(id), "quoted");
});

test("approving creates one order, even when sent twice at once", async () => {
  const a = await person();
  const { id, reference } = await quoted(a.uid);
  const results = await Promise.all([1, 2, 3].map(() => call("POST", "/api/account/quotation", approve(id), a)));
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200]);
  assert.equal(await status(id), "approved");
  const saved = (await order(id)).data();
  assert.equal(saved.reference, reference);
  assert.equal(saved.total, 21000);
  assert.equal(saved.paid, 0);
  assert.equal(saved.stage, "awaiting-advance");
  assert.equal(saved.history.length, 1);
  assert.equal(saved.address.phone, "+919876543210");
  assert.match((await call("GET", `/account/enquiries/${id}`, undefined, a)).text, /Waiting for the advance/);
  const late = await call("POST", "/api/account/quotation", { answer: "decline", enquiry: id, quotation: "q1", note: "" }, a);
  assert.equal(late.status, 409);
});

test("without an advance the order is confirmed at once", async () => {
  const a = await person();
  const { id } = await quoted(a.uid, { advance: 0 });
  assert.equal((await call("POST", "/api/account/quotation", approve(id), a)).status, 200);
  assert.equal((await order(id)).get("stage"), "confirmed");
});

test("refuses to approve what the customer did not properly agree to", async () => {
  const a = await person();
  const { id } = await quoted(a.uid);
  const cases = [
    [approve(id, { total: 20000 }), 409], [approve(id, { agreed: false }), 422], [approve(id, { address: { ...address, pincode: "12" } }), 422],
    [approve(id, { price: 1 }), 422], [approve(id, { quotation: "q9" }), 404], [{ answer: "changes", enquiry: id, quotation: "q1", note: " " }, 422],
  ];
  for (const [body, expected] of cases) assert.equal((await call("POST", "/api/account/quotation", body, a)).status, expected, JSON.stringify(body));

  const expired = await quoted(a.uid, { validUntil: inDays(-1) });
  assert.equal((await call("POST", "/api/account/quotation", approve(expired.id), a)).code, "expired");
  const wrongSum = await quoted(a.uid, { total: 1 });
  assert.equal((await call("POST", "/api/account/quotation", approve(wrongSum.id, { total: 1 }), a)).status, 404);
  const replaced = await quoted(a.uid);
  await addQuotation(replaced.id, "q2", { number: 2 });
  assert.equal((await call("POST", "/api/account/quotation", approve(replaced.id), a)).code, "changed");
  const unverified = await person({ emailVerified: false });
  const theirs = await quoted(unverified.uid);
  assert.equal((await call("POST", "/api/account/quotation", approve(theirs.id), unverified)).code, "unverified");
  for (const e of [id, expired.id, wrongSum.id, replaced.id, theirs.id]) assert.equal((await order(e)).exists, false);
});

test("a customer can ask for changes, get a new quotation, and decline it", async () => {
  const a = await person();
  const { id } = await quoted(a.uid);
  assert.equal((await call("POST", "/api/account/quotation", { answer: "changes", enquiry: id, quotation: "q1", note: "A plainer border please" }, a)).status, 200);
  assert.equal(await status(id), "changes-requested");
  await addQuotation(id, "q2", { number: 2, items: [{ label: "All in", amount: 18000 }], total: 18000 });
  const page = await call("GET", `/account/enquiries/${id}`, undefined, a);
  assert.match(page.text, /18,000/);
  assert.match(page.text, /A plainer border please/);
  assert.equal((await call("POST", "/api/account/quotation", { answer: "decline", enquiry: id, quotation: "q2", note: "" }, a)).status, 200);
  assert.equal(await status(id), "declined");
  assert.equal((await order(id)).exists, false);
});

test("a guest's enquiry joins an account only with its reference and mobile number", async () => {
  const [a, b] = [await person(), await person()];
  const id = randomUUID();
  const reference = newReference();
  await addEnquiry(id, { reference });
  assert.equal((await call("POST", "/api/account/claim", { reference, phone: "9876500000" }, a)).status, 404);
  assert.equal((await call("POST", "/api/account/claim", { reference: "AF-2222222", phone: "9876543210" }, a)).status, 404);
  assert.equal((await call("POST", "/api/account/claim", { reference, phone: "9876543210" })).status, 401);
  const joined = await call("POST", "/api/account/claim", { reference: reference.toLowerCase().replace("-", " "), phone: "+91 98765 43210" }, a);
  assert.deepEqual([joined.status, joined.id], [200, id]);
  assert.equal((await call("POST", "/api/account/claim", { reference, phone: "9876543210" }, b)).status, 404, "it cannot be taken over");
  assert.equal((await db.collection("enquiries").doc(id).get()).get("customerUid"), a.uid);
});

test("tracking shows progress only, and limits guessing", async () => {
  const a = await person();
  const id = randomUUID();
  const reference = newReference();
  await addEnquiry(id, { customerUid: a.uid, reference, status: "approved" });
  await addOrder(id, { customerUid: a.uid, reference });
  const found = await call("POST", "/api/track", { reference, phone: "9876543210" });
  assert.equal(found.status, 200);
  assert.equal(found.tracking.label, "Stitching");
  assert.deepEqual(found.tracking.order.steps.map((s) => s.done), [true, true, true, false, false, false, false, false]);
  for (const secret of ["Asha", "Sample Street", "21000", id, "98765"]) assert.ok(!found.text.includes(secret), secret);
  assert.equal((await call("POST", "/api/track", { reference, phone: "9876500000" })).status, 404);
  const from = `10.7.7.${Math.floor(Math.random() * 250)}`;
  const tries = [];
  for (let i = 0; i < 21; i++) tries.push((await call("POST", "/api/track", { reference: "AF-2222222", phone: "9876543210" }, { from })).status);
  assert.equal(tries[19], 404);
  assert.equal(tries[20], 429);
  // One home has countless IPv6 addresses, so its network counts, however it is written
  const home = `2001:db8:${Math.floor(Math.random() * 6e4).toString(16)}`;
  const guess = (address) => call("POST", "/api/track", { reference: "AF-2222222", phone: "9876543210" }, { from: address }).then((r) => r.status);
  for (let i = 0; i < 20; i++) assert.equal(await guess(i % 2 ? `${home}:7:aa:bb:cc:${i}` : `${home}:0007::${i}`), 404);
  assert.equal(await guess(`${home}:7:1:2:3:4`), 429);
  assert.equal(await guess(`${home}:8::1`), 404);
});

test("appointments are requests, belong to one customer, and are limited", async () => {
  const [a, b] = [await person(), await person()];
  const request = { purpose: "fitting", date: inDays(5), time: "morning", where: "", phone: "9876543210", note: "" };
  assert.ok((await call("POST", "/api/account/appointments", { ...request, purpose: "measurement" }, a)).errors.where);
  const several = (await call("POST", "/api/account/appointments", { ...request, purpose: "measurement", time: "", date: "" }, a)).errors;
  assert.deepEqual(Object.keys(several).sort(), ["date", "time", "where"], "everything that is missing is said at once");
  assert.equal((await call("POST", "/api/account/appointments", { ...request, date: inDays(-2) }, a)).status, 422);
  assert.equal((await call("POST", "/api/account/appointments", { ...request, status: "confirmed" }, a)).status, 422);
  const results = [];
  for (let i = 0; i < 4; i++) results.push((await call("POST", "/api/account/appointments", request, a)).status);
  assert.deepEqual(results, [201, 201, 201, 409]);
  const mine = await db.collection("appointments").where("customerUid", "==", a.uid).get();
  assert.ok(mine.docs.every((d) => d.get("status") === "requested" && d.get("confirmed") === null));
  const { id } = mine.docs[0];
  assert.equal((await call("DELETE", "/api/account/appointments", { id }, b)).status, 404);
  assert.equal((await call("DELETE", "/api/account/appointments", { id }, a)).status, 200);
  assert.equal((await db.collection("appointments").doc(id).get()).get("status"), "cancelled");
  assert.match((await call("GET", "/account/appointments", undefined, a)).text, /Waiting for us to confirm/);
});

let sender = 0;
test("an enquiry sent while signed in joins the account, with its appointment", async () => {
  const a = await person();
  const submit = async (cookie) => {
    const body = enquiryBody({ ...appointmentAnswers, name: "Asha Sample", phone: "9876543210", instructions: `Number ${sender}` });
    const response = await fetch(`${site}/api/enquiries`, {
      method: "POST", body: JSON.stringify(body),
      headers: { "Content-Type": "application/json", Origin: site, "X-Forwarded-For": `10.2.0.${++sender}`, ...(cookie && { Cookie: cookie }) },
    });
    return { id: body.id, ...(await response.json()) };
  };
  const mine = await submit(a.cookie);
  assert.equal(mine.inAccount, true);
  assert.equal((await db.collection("enquiries").doc(mine.id).get()).get("customerUid"), a.uid);
  assert.equal((await db.collection("appointments").doc(mine.id).get()).get("customerUid"), a.uid);
  assert.match((await call("GET", "/account", undefined, a)).text, new RegExp(mine.reference));
  const page = (await call("GET", `/account/enquiries/${mine.id}`, undefined, a)).text;
  assert.match(page, /Sector 18, near the metro, Noida, 201301/);
  assert.match(page, /12 Sample Street, Delhi, Delhi, 110001/);
  const guest = await submit("afsaira-session=nonsense");
  assert.equal(guest.inAccount, false);
  assert.equal((await db.collection("enquiries").doc(guest.id).get()).get("customerUid"), null);
  const joined = await call("POST", "/api/account/claim", { reference: guest.reference, phone: "9876543210" }, a);
  assert.equal(joined.status, 200);
  assert.equal((await db.collection("appointments").doc(guest.id).get()).get("customerUid"), a.uid);
});

test("a customer sees and deletes only their own measurements", async () => {
  const [a, b] = [await person(), await person()];
  const submit = async (change, cookie) => {
    const body = enquiryBody({ ...formAnswers, phone: "9822200001", ...change });
    const response = await fetch(`${site}/api/enquiries`, {
      method: "POST", body: JSON.stringify(body),
      headers: { "Content-Type": "application/json", Origin: site, "X-Forwarded-For": `10.2.1.${++sender}`, ...(cookie && { Cookie: cookie }) },
    });
    assert.equal(response.status, 201);
    return { id: body.id, ...(await response.json()) };
  };
  const records = (id) => db.collection("measurements").where("enquiryId", "==", id).get();
  assert.match((await call("GET", "/account/measurements", undefined, a)).text, /Nothing here yet/);
  const first = await submit({}, a.cookie);
  const newest = await submit({ measurements: { ...formAnswers.measurements, waist: "33.25" } }, a.cookie);
  const page = (await call("GET", "/account/measurements", undefined, a)).text;
  assert.match(page, /33\.25 inches/);
  assert.ok(!page.includes("30.5 inches"), "only the latest is shown");
  assert.doesNotMatch((await call("GET", "/account/measurements", undefined, b)).text, /33\.25/);
  assert.equal((await call("GET", "/account/measurements")).status, 307);
  // Offered again in the form, to this customer only
  assert.match((await call("GET", "/custom-stitching", undefined, a)).text, /33\.25/);
  assert.doesNotMatch((await call("GET", "/custom-stitching", undefined, b)).text, /33\.25/);

  const id = `${newest.id}-own`;
  assert.equal((await call("DELETE", "/api/account/measurements", { id })).status, 401);
  assert.equal((await call("DELETE", "/api/account/measurements", { id }, b)).status, 404);
  assert.equal((await call("DELETE", "/api/account/measurements", { id: "../x" }, a)).status, 422);
  assert.equal((await records(newest.id)).size, 1);
  assert.equal((await call("DELETE", "/api/account/measurements", { id }, a)).status, 200);
  assert.equal((await records(newest.id)).size + (await records(first.id)).size, 0, "earlier ones go too");
  assert.equal((await db.collection("enquiries").doc(newest.id).get()).get("measurement.values.waist"), 33.25, "the enquiry keeps its copy");

  // Sent as a guest and added to the account later
  const guest = await submit({ garment: "kurti", measurements: { bust: "36", waist: "31.75", hip: "39", shoulder: "14", sleeve: "17", topLength: "42" } });
  assert.equal((await call("POST", "/api/account/claim", { reference: guest.reference, phone: "9822200001" }, b)).status, 200);
  assert.match((await call("GET", "/account/measurements", undefined, b)).text, /31\.75 inches/);
});

test("an account whose registration was cut off has to agree before its details are kept", async () => {
  const a = await person();
  await db.collection("customers").doc(a.uid).update({ name: "", consent: { privacy: false, policy: "draft" } });
  assert.match((await call("GET", "/account", undefined, a)).text, /almost ready/);
  assert.ok((await call("PUT", "/api/account/profile", { name: "Asha New", phone: "" }, a)).errors.agreed);
  assert.equal((await call("PUT", "/api/account/profile", { name: "Asha New", phone: "", agreed: true }, a)).status, 200);
  assert.equal((await db.collection("customers").doc(a.uid).get()).get("consent.privacy"), true);
  assert.doesNotMatch((await call("GET", "/account", undefined, a)).text, /almost ready/);
  assert.equal((await call("PUT", "/api/account/profile", { name: "Asha Again", phone: "" }, a)).status, 200);
});

test("details can be changed, and the confirmation email sent again a few times", async () => {
  const a = await person({ emailVerified: false });
  assert.equal((await call("PUT", "/api/account/profile", { name: "A", phone: "" }, a)).status, 422);
  assert.equal((await call("PUT", "/api/account/profile", { name: "Asha New", phone: "", role: "owner" }, a)).status, 422);
  assert.equal((await call("PUT", "/api/account/profile", { name: "Asha New", phone: "" }, a)).status, 200);
  assert.match((await call("GET", "/account/details", undefined, a)).text, /Asha New/);
  const tries = [];
  for (let i = 0; i < 4; i++) tries.push((await call("POST", "/api/account/verify-email", {}, a)).status);
  assert.deepEqual(tries, [200, 200, 200, 429]);
  const sent = await (await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${services.FIREBASE_PROJECT_ID}/oobCodes`)).json();
  assert.equal(sent.oobCodes.filter((c) => c.email === a.email && c.requestType === "VERIFY_EMAIL").length, 3);
});

test("while accounts are closed, or an emulator is set for a real project, nothing opens", async () => {
  const a = await person();
  const cases = [[3187, { ACCOUNTS_OPEN: "false" }], [3186, { FIREBASE_PROJECT_ID: "afsaira-live", FIREBASE_CLIENT_EMAIL: "x@example.com", FIREBASE_PRIVATE_KEY: "x" }]];
  await Promise.all(cases.map(async ([port, env]) => {
    const child = await startSite(port, { ...services, ...env });
    try {
      const to = `http://localhost:${port}`;
      assert.match((await call("GET", "/account", undefined, { ...a, to })).text, /Accounts are not open yet/);
      assert.match((await call("GET", "/track-order", undefined, { to })).text, /Tracking is not open yet/);
      assert.equal((await call("POST", "/api/track", { reference: "AF-2345678", phone: "9876543210" }, { to })).status, 503);
      assert.equal((await call("POST", "/api/session", { idToken: "x".repeat(50) }, { to })).status, 503);
    } finally {
      child.removeAllListeners("exit");
      child.kill();
    }
  }));
});
