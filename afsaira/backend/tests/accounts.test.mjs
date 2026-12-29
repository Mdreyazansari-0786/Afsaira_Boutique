// Accounts, quotations, orders, tracking and appointments, against the built
// website with the Auth and Firestore emulators. Run with: npm test
import { anySlot, bookingBody, homeAnswers } from "./support/answers.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { newReference, visit } from "./support/client.mjs";
import { cloudinaryUrl, startCloudinary } from "./support/cloudinary.mjs";
import { addEnquiry, addOrder, addQuotation, auth, db, inDays, openForBusiness } from "./support/sample.mjs";
import { startSite } from "./support/site.mjs";

const PORT = 3189;
const CLOUD = 3188;
const site = `http://localhost:${PORT}`;
const services = {
  ENQUIRIES_OPEN: "true", ACCOUNTS_OPEN: "true", FIREBASE_PROJECT_ID: process.env.GCLOUD_PROJECT ?? "demo-afsaira",
  // The real address has https, and so its cookies are for https only
  FRONTEND_URL: "https://shop.example", EXTRA_ORIGINS: [PORT, 3187, 3186].map((port) => `http://localhost:${port}`).join(), FIREBASE_WEB_API_KEY: "test-key", CLOUDINARY_URL: cloudinaryUrl(CLOUD),
};
const { call, person } = visit(site);

let server;
let cloud;
before(async () => {
  await openForBusiness();
  cloud = await startCloudinary(CLOUD);
  server = await startSite(PORT, services);
});
after(() => {
  server?.stop();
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

test("registering saves the account in the database, signs in and never keeps the password", async () => {
  const email = `new-${randomUUID().slice(0, 8)}@example.com`;
  const details = { name: "Meera Test", email: email.toUpperCase(), phone: "98765 01234", password: "Try-this-9", confirm: "Try-this-9", agreed: true };
  const register = (change = {}, options) => call("POST", "/api/auth/register", { ...details, ...change }, options);
  for (const [change, field] of [[{ name: "" }, "name"], [{ email: "nope" }, "email"], [{ phone: "12" }, "phone"], [{ password: "short", confirm: "short" }, "password"], [{ confirm: "other-pass-1" }, "confirm"], [{ agreed: false }, "agreed"]]) {
    const wrong = await register(change);
    assert.equal(wrong.status, 422, field);
    assert.ok(wrong.errors[field], field);
  }
  assert.equal((await register({ role: "owner" })).status, 422, "nobody can make themselves staff");
  assert.equal((await register({}, { headers: { Origin: "https://evil.example" } })).status, 403);

  const made = await register();
  assert.deepEqual([made.status, made.signedIn], [201, true], made.text);
  const cookie = made.headers.get("set-cookie").split(";")[0];
  const user = await auth.getUserByEmail(email);
  const saved = (await db.collection("customers").doc(user.uid).get()).data();
  assert.deepEqual([saved.name, saved.phone, saved.consent.privacy], ["Meera Test", "+919876501234", true]);
  assert.ok(!JSON.stringify(saved).includes(details.password) && !made.text.includes(details.password));
  assert.equal((await db.collection("staff").doc(user.uid).get()).exists, false);
  const me = await call("GET", "/api/auth/me", undefined, { cookie });
  assert.deepEqual([me.customer.email, me.staff], [email, null]);

  const again = await register();
  assert.deepEqual([again.status, again.code], [409, "email-taken"]);
  assert.ok(again.errors.email);
  const login = (password) => call("POST", "/api/auth/login", { email, password });
  assert.deepEqual([(await login("wrong-pass-1")).status, (await login("wrong-pass-1")).code, (await login(details.password)).status], [401, "wrong-password", 200]);
});

test("a customer is told that the admin area is not theirs, and a visitor is asked to sign in there", async () => {
  const a = await person();
  const place = async (path, who) => (await call("GET", path, undefined, who)).headers.get("location");
  for (const path of ["/admin", "/admin/orders", "/admin/products/new"]) {
    assert.equal(await place(path, a), "/admin/access-denied", path);
    assert.match(await place(path), /^\/admin\/login\?next=/, path);
  }
  assert.equal((await call("GET", "/admin/login")).status, 200);
  for (const path of ["/api/admin/dashboard", "/api/admin/orders", "/api/admin/customers", "/api/admin/stitching/bookings"]) {
    assert.deepEqual([(await call("GET", path)).status, (await call("GET", path, undefined, a)).status], [401, 403], path);
  }
  const denied = await call("POST", "/api/auth/login", { email: a.email, password: "sample-pass-1", admin: true });
  assert.deepEqual([denied.status, denied.code, denied.headers.get("set-cookie")], [403, "not-staff", null]);
});

test("refuses foreign sign-ins and made-up cookies", async () => {
  const a = await person();
  assert.equal((await call("POST", "/api/auth/login", { email: a.email, password: "sample-pass-1" }, { headers: { Origin: "https://evil.example" } })).status, 403);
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
  const out = await call("POST", "/api/auth/logout", {}, a);
  assert.match(out.headers.get("set-cookie"), /afsaira-session=;.*Expires=Thu, 01 Jan 1970/i);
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
  assert.equal((await call("GET", `/api/account/pictures/${id}/0`)).status, 401);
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

let sender = 0;
async function book(cookie, change = {}) {
  const body = bookingBody({ ...homeAnswers, ...anySlot(), name: "Asha Sample", phone: `98${String(Date.now()).slice(-6)}${10 + ++sender}`, ...change });
  const result = await call("POST", "/api/stitching/bookings", body, { cookie, from: `10.2.0.${sender}` });
  assert.equal(result.status, 201, result.text);
  return { id: body.id, ...body.answers, reference: result.reference, inAccount: result.inAccount };
}
const visitOf = async (id) => (await db.collection("appointments").doc(id).get()).data();
const holders = async ({ visit: type, date, time }) => (await db.doc(`slots/${type}_${date}_${time.replace(":", "")}`).get()).get("holders") ?? [];

test("a booking made while signed in joins the account, and a guest's can be added later", async () => {
  const a = await person();
  const mine = await book(a.cookie);
  assert.equal(mine.inAccount, true);
  assert.deepEqual([(await db.collection("enquiries").doc(mine.id).get()).get("customerUid"), (await visitOf(mine.id)).customerUid], [a.uid, a.uid]);
  assert.match((await call("GET", "/account", undefined, a)).text, new RegExp(mine.reference));
  assert.match((await call("GET", `/account/enquiries/${mine.id}`, undefined, a)).text, /12 Sample Street, Near the metro, Noida, 201301/);
  const guest = await book("afsaira-session=nonsense");
  assert.equal(guest.inAccount, false);
  assert.equal((await visitOf(guest.id)).customerUid, null);
  assert.equal((await call("POST", "/api/account/claim", { reference: guest.reference, phone: guest.phone }, a)).status, 200);
  assert.equal((await visitOf(guest.id)).customerUid, a.uid);
});

test("customers move, accept and cancel their own appointments, never anybody else's", async () => {
  const [a, b] = [await person(), await person()];
  const mine = await book(a.cookie);
  const say = (who, answer) => call("PATCH", `/api/stitching/bookings/${mine.id}`, answer, who);
  const other = anySlot();
  assert.equal((await say(undefined, { answer: "cancel" })).status, 401);
  assert.equal((await say(b, { answer: "cancel" })).status, 404);
  assert.equal((await say(a, { answer: "confirm" })).status, 422);
  assert.equal((await say(a, { answer: "accept" })).code, "changed", "there is nothing to accept yet");
  assert.equal((await say(a, { answer: "move", date: inDays(5), time: "11:30" })).code, "slot-taken");
  assert.equal((await say(a, { answer: "move", ...other })).status, 200);
  let saved = await visitOf(mine.id);
  assert.deepEqual([saved.status, saved.preferredDate, saved.preferredTime, saved.confirmed], ["requested", other.date, other.time, null]);
  assert.ok(!(await holders(mine)).includes(mine.id) && (await holders({ ...mine, ...other })).includes(mine.id));
  assert.match((await call("GET", "/account/appointments", undefined, a)).text, /Pending/);
  assert.ok(!(await call("GET", "/account/appointments", undefined, b)).text.includes(mine.reference));

  assert.equal((await say(a, { answer: "cancel" })).status, 200);
  assert.equal((await say(a, { answer: "cancel" })).status, 200, "sent twice, it is still cancelled");
  saved = await visitOf(mine.id);
  assert.deepEqual([saved.status, saved.cancelledBy, await holders({ ...mine, ...other })], ["cancelled", "customer", (await holders({ ...mine, ...other })).filter((h) => h !== mine.id)]);
  assert.equal((await say(a, { answer: "move", ...anySlot() })).code, "changed");
});

test("without an account, the reference and the mobile number together answer for an appointment", async () => {
  const guest = await book();
  const say = (who, answer = "cancel") => call("POST", "/api/stitching/bookings/answer", { who, answer: { appointment: guest.id, answer } });
  assert.equal((await say({ reference: guest.reference, phone: "9876500000" })).status, 404);
  assert.equal((await say({ reference: "AF-2222222", phone: guest.phone })).status, 404);
  assert.equal((await visitOf(guest.id)).status, "requested");
  assert.equal((await say({ reference: guest.reference, phone: guest.phone })).status, 200);
  assert.equal((await visitOf(guest.id)).status, "cancelled");
});

test("what customers once wrote down about their size stays stored, and is shown only with their own old request", async () => {
  const a = await person();
  const id = randomUUID();
  await addEnquiry(id, { customerUid: a.uid, reference: newReference(), measurement: { method: "online", unit: "in", values: { bust: 33.25 }, note: null } });
  assert.match((await call("GET", `/account/enquiries/${id}`, undefined, a)).text, /33\.25/);
  for (const path of ["/account", "/custom-stitching"]) assert.ok(!(await call("GET", path, undefined, a)).text.includes("33.25"), path);
  assert.equal((await db.collection("enquiries").doc(id).get()).get("measurement.values.bust"), 33.25);
  for (const [method, path] of [["GET", "/account/measurements"], ["DELETE", "/api/account/measurements"]]) assert.ok([307, 308, 404].includes((await call(method, path, undefined, a)).status), path);
});

test("an account whose registration was cut off has to agree before its details are kept", async () => {
  const a = await person();
  await db.collection("customers").doc(a.uid).update({ name: "", consent: { privacy: false, policy: "draft" } });
  assert.match((await call("GET", "/account", undefined, a)).text, /almost ready/);
  assert.ok((await call("PUT", "/api/auth/profile", { name: "Asha New", phone: "" }, a)).errors.agreed);
  assert.equal((await call("PUT", "/api/auth/profile", { name: "Asha New", phone: "", agreed: true }, a)).status, 200);
  assert.equal((await db.collection("customers").doc(a.uid).get()).get("consent.privacy"), true);
  assert.doesNotMatch((await call("GET", "/account", undefined, a)).text, /almost ready/);
  assert.equal((await call("PUT", "/api/auth/profile", { name: "Asha Again", phone: "" }, a)).status, 200);
});

test("details can be changed, and the confirmation email sent again a few times", async () => {
  const a = await person({ emailVerified: false });
  assert.equal((await call("PUT", "/api/auth/profile", { name: "A", phone: "" }, a)).status, 422);
  assert.equal((await call("PUT", "/api/auth/profile", { name: "Asha New", phone: "", role: "owner" }, a)).status, 422);
  assert.equal((await call("PUT", "/api/auth/profile", { name: "Asha New", phone: "" }, a)).status, 200);
  assert.match((await call("GET", "/account/details", undefined, a)).text, /Asha New/);
  const tries = [];
  for (let i = 0; i < 4; i++) tries.push((await call("POST", "/api/auth/verify-email", {}, a)).status);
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
      assert.equal((await call("POST", "/api/auth/login", { email: a.email, password: "sample-pass-1" }, { to })).status, 503);
    } finally {
      child.stop();
    }
  }));
});
