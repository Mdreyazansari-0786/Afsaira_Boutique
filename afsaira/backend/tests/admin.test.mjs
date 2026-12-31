// The admin area: who may open it, and every change staff can make. Against the
// built website with local emulators. Run with: npm test
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { anySlot, bookingBody, homeAnswers } from "./support/answers.mjs";
import { newReference, visit } from "./support/client.mjs";
import { cloudinaryUrl, startCloudinary } from "./support/cloudinary.mjs";
import { addEnquiry, addMeasurements, addOrder, addPayment, addProduct, addQuotation, addStaff, addUser, auth, db, inDays, openForBusiness, passes } from "./support/sample.mjs";
import { startSite } from "./support/site.mjs";

const PORT = 3177;
const CLOUD = 3176;
const site = `http://localhost:${PORT}`;
const { call, person } = visit(site);

let server;
let cloud;
let owner;
const staff = {};
before(async () => {
  await openForBusiness();
  cloud = await startCloudinary(CLOUD);
  server = await startSite(PORT, {
    ENQUIRIES_OPEN: "true", ACCOUNTS_OPEN: "true", FIREBASE_PROJECT_ID: process.env.GCLOUD_PROJECT ?? "demo-afsaira",
    FIREBASE_WEB_API_KEY: "test-key", CLOUDINARY_URL: cloudinaryUrl(CLOUD),
  });
  owner = await person({ name: "Test Owner" });
  await addStaff(owner.uid, { role: "owner", name: "Test Owner", email: owner.email });
  for (const area of ["enquiries", "orders", "money", "website"]) {
    staff[area] = await person({ name: `Staff ${area}` });
    await addStaff(staff[area].uid, { areas: [area], email: staff[area].email });
  }
});
after(() => {
  server?.stop();
  cloud?.server.close();
});

/** The admin pages ask the website to show a change at once. */
const refresh = async (who, result) => {
  if (result.status < 300) assert.equal((await call("POST", "/refresh", {}, { cookie: who.cookie })).status, 200);
  return result;
};
const forVisitors = /^(showcase|settings|products|gallery|picture|homepage)\./;
const act = async (who, action, data) => {
  const result = await call("POST", "/api/admin/actions", { action, ...data }, { cookie: who?.cookie });
  return forVisitors.test(action) ? refresh(who, result) : result;
};
const page = (who, path) => call("GET", path, undefined, { cookie: who?.cookie });
const get = async (path) => (await db.doc(path).get()).data();
const ok = (result) => assert.equal(result.status, 200, result.text);
const no = (result, status, code) => assert.deepEqual([result.status, result.code], [status, code]);

async function enquiry(change = {}) {
  const id = randomUUID();
  const reference = newReference();
  await addEnquiry(id, { reference, ...change });
  return { id, reference };
}
async function order(change = {}) {
  const { id, reference } = await enquiry({ status: "approved", quotationId: "q1" });
  await addQuotation(id, "q1", { status: "approved" });
  await addOrder(id, { customerUid: null, reference, paid: 0, ...change });
  return { id, reference };
}
const quote = (id, change = {}) => ({
  enquiry: id, replaces: null, items: [{ label: "Silk", amount: "₹9,500" }, { label: "Stitching", amount: "5500" }],
  advance: "5,000", expectedBy: inDays(30), validUntil: inDays(10), message: "", ...change,
});
const pay = (id, amount, change = {}) => ({ id: randomUUID(), order: id, kind: "received", amount: String(amount), method: "upi", paidOn: inDays(0), note: "", ...change });

const pages = {
  "/admin/enquiries": ["enquiries"], "/admin/quotations": ["enquiries"], "/admin/appointments": ["enquiries"], "/admin/questions": ["enquiries"], "/admin/availability": ["enquiries"], "/admin/customers": ["enquiries", "orders"], "/admin/messages": ["enquiries", "orders"], "/admin/setup": [],
  "/admin/orders": ["orders", "money"], "/admin/production": ["orders"], "/admin/delivery": ["orders"], "/admin/payments": ["money"], "/admin/reports": ["money"],
  "/admin/gallery": ["website"], "/admin/products": ["website"], "/admin/products/new": ["website"], "/admin/categories": ["website"], "/admin/homepage": ["website"], "/admin/staff": [], "/admin/settings": [],
};

test("only the right staff can open each page", async () => {
  const customer = await person();
  const e = await enquiry();
  const o = await order();
  const piece = randomUUID();
  await addProduct(piece, { published: false });
  const all = { ...pages, [`/admin/products/${piece}`]: ["website"], [`/admin/enquiries/${e.id}`]: ["enquiries"], [`/admin/customers/guest-${e.id}`]: ["enquiries", "orders"], [`/admin/orders/${o.id}`]: ["orders", "money"] };
  await Promise.all(
    Object.entries(all).map(async ([path, areas]) => {
      const out = await page(null, path);
      assert.equal(out.status, 307, path);
      assert.match(out.headers.get("location"), /^\/admin\/login\?next=%2Fadmin/);
      const denied = await page(customer, path);
      assert.deepEqual([denied.status, denied.headers.get("location")], [307, "/admin/access-denied"], `customer ${path}`);
      const mine = await page(owner, path);
      assert.equal(mine.status, 200, `owner ${path}`);
      assert.match(mine.text, /noindex/);
      for (const [area, who] of Object.entries(staff)) assert.equal((await page(who, path)).status, areas.includes(area) ? 200 : 307, `${area} ${path}`);
    }),
  );
  const refused = await page(customer, `/admin/enquiries/${e.id}`);
  assert.ok(!refused.text.includes(e.reference) && !refused.text.includes("/admin/payments"));
  assert.equal((await page(null, "/admin")).status, 307);
  assert.equal((await page(customer, "/admin")).status, 307);
  assert.equal((await page(owner, "/admin/enquiries/nothing-here")).status, 404);
  assert.equal((await page(owner, "/admin/none")).status, 404);
});

test("the overview shows only what someone may open", async () => {
  await enquiry();
  const website = await page(staff.website, "/admin");
  assert.equal(website.status, 200);
  assert.ok(!/Designs and quotations|Pending orders|Pending bookings|Revenue|Next appointments|Due within|Recent activity/.test(website.text));
  assert.ok(!website.text.includes('href="/admin/payments"') && website.text.includes('href="/admin/gallery"'));
  assert.match((await page(staff.enquiries, "/admin")).text, /Designs and quotations/);
});

test("changes need the right person, this website and a known action", async () => {
  const customer = await person();
  const { id } = await enquiry();
  const note = { enquiry: id, note: "x" };
  no(await act(null, "enquiry.note", note), 401, "signed-out");
  no(await act(customer, "enquiry.note", note), 403, "not-staff");
  no(await act(staff.orders, "enquiry.note", note), 403, "not-allowed");
  no(await act(staff.orders, "payment.add", {}), 403, "not-allowed");
  no(await act(staff.money, "order.stage", {}), 403, "not-allowed");
  no(await act(staff.enquiries, "staff.add", {}), 403, "not-allowed");
  no(await act(staff.enquiries, "quotation.usual", {}), 403, "not-allowed");
  no(await call("POST", "/api/admin/actions", { action: "enquiry.note", ...note }, { cookie: owner.cookie, headers: { Origin: "https://elsewhere.example" } }), 403, "refused");
  for (const action of ["nothing", "constructor", "__proto__", 5]) assert.ok([400, 422].includes((await act(owner, action, note)).status), String(action));
  no(await act(owner, "enquiry.note", { ...note, status: "approved" }), 422, "invalid");
  assert.equal((await get(`enquiries/${id}`)).staffNote, undefined);
  ok(await act(staff.enquiries, "enquiry.note", note));
  assert.equal((await get(`enquiries/${id}`)).staffNote, "x");
});

/** Every change, and the areas that may make it. Owners may make all of them. */
const allowed = {
  "enquiry.status": ["enquiries"], "enquiry.ask": ["enquiries"], "enquiry.answer": ["enquiries"], "enquiry.note": ["enquiries"], "enquiry.no-whatsapp": ["enquiries"],
  "quotation.draft": ["enquiries"], "quotation.discard": ["enquiries"], "quotation.send": ["enquiries"], "quotation.usual": [],
  "appointment.confirm": ["enquiries"], "appointment.propose": ["enquiries"], "question.done": ["enquiries"], "question.remove": [], "appointment.finish": ["enquiries"],
  "order.stage": ["orders"], "order.quality": ["orders"], "order.release": ["money"], "order.dispatch": ["orders"], "order.date": ["orders"], "order.note": ["orders", "money"], "order.cancel": ["orders"], "order.waive": ["money"],
  "payment.add": ["money"], "payment.void": ["money"], "payment.check": ["money"],
  "parcel.quote": ["orders"], "parcel.book": ["orders"], "parcel.pickup": ["orders"], "parcel.check": ["orders"], "parcel.cancel": ["orders"],
  "message.retry": ["enquiries", "orders"], "message.drop": ["enquiries", "orders"],
  "gallery.edit": ["website"], "products.edit": ["website"], "products.stock": ["website"], "picture.edit": ["website"], "picture.order": ["website"], "picture.remove": ["website"], "showcase.order": ["website"],
  "homepage.film": ["website"], "homepage.poster-off": ["website"], "settings.homepage": ["website"], "settings.gallery": ["website"], "settings.booking": ["enquiries"], "settings.areas": [], "settings.store": [], "settings.shop": [], "settings.notifications": [],
  "showcase.publish": ["website"], "showcase.first": ["website"], "showcase.remove": ["website"],
  "category.add": ["website"], "category.edit": ["website"], "category.order": ["website"], "category.remove": ["website"],
  "alert.seen": ["enquiries", "orders", "money", "website"],
  "staff.add": [], "staff.remove": [],
  "privacy.erase": [], "privacy.close": [],
};

test("every single change is refused to everyone who may not make it", async () => {
  // A change added to the code without a line above fails here
  const route = await readFile(new URL("../src/services/admin/actions.ts", import.meta.url), "utf8");
  assert.deepEqual([...route.matchAll(/^ {2}"([\w.-]+)": \{ need/gm)].map((m) => m[1]).sort(), Object.keys(allowed).sort());
  const customer = await person();
  await Promise.all(
    Object.entries(allowed).map(async ([action, areas]) => {
      no(await act(null, action, {}), 401, "signed-out");
      no(await act(customer, action, {}), 403, "not-staff");
      // Taking the poster off needs no details, so an empty change would really do it
      if (action === "homepage.poster-off") return no(await act(staff.orders, action, {}), 403, "not-allowed");
      for (const [area, who] of Object.entries(staff)) {
        const result = await act(who, action, {});
        // An empty change from the right person gets as far as the check of its contents
        assert.deepEqual([result.status, result.code], areas.includes(area) ? [422, "invalid"] : [403, "not-allowed"], `${area} ${action}`);
      }
    }),
  );
});

test("access ends at once when it is taken away, and unconfirmed emails never get in", async () => {
  const someone = await person();
  await addStaff(someone.uid, { areas: ["enquiries"] });
  assert.equal((await page(someone, "/admin/enquiries")).status, 200);
  ok(await act(owner, "staff.remove", { uid: someone.uid }));
  assert.equal((await page(someone, "/admin/enquiries")).status, 307);

  const unconfirmed = await person({ emailVerified: false });
  await addStaff(unconfirmed.uid, { role: "owner" });
  assert.equal((await page(unconfirmed, "/admin")).status, 307);
  no(await act(unconfirmed, "staff.remove", { uid: owner.uid }), 403, "not-staff");
  await db.doc(`staff/${unconfirmed.uid}`).delete();
});

test("staff sign in again after twelve hours, while their customer pages stay open", async () => {
  // The emulator accepts unsigned cookies, so an older sign-in can be played
  const [name, value] = owner.cookie.split("=");
  const [head, body] = value.split(".");
  const signedIn = (hours) => {
    const claims = { ...JSON.parse(Buffer.from(body, "base64url")), auth_time: Math.floor(Date.now() / 1000 - hours * 3600) };
    return { cookie: `${name}=${head}.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.` };
  };
  // Accounts made a moment ago refuse older sign-ins, so give this one a longer past
  await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:update`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer owner" }, body: JSON.stringify({ localId: owner.uid, validSince: "1000000000" }),
  });
  assert.equal((await page(signedIn(11), "/admin")).status, 200);
  const old = signedIn(13);
  assert.equal((await page(old, "/admin")).status, 307);
  no(await act(old, "staff.remove", { uid: "x" }), 401, "signed-out");
  assert.equal((await page(old, "/account")).status, 200);
  // The sign-in page shows its form instead of sending them round in circles
  assert.equal((await page(old, "/admin/login?next=%2Fadmin")).status, 200);
});

test("owners manage staff by the email of a confirmed account", async () => {
  const email = `helper-${randomUUID().slice(0, 8)}@example.com`;
  const add = (change = {}) => act(owner, "staff.add", { email, role: "staff", areas: ["orders"], ...change });
  no(await add(), 409, "no-account");
  const uid = await addUser({ email, emailVerified: false });
  no(await add(), 409, "no-account");
  await auth.updateUser(uid, { emailVerified: true });
  assert.ok((await add({ areas: [] })).errors.areas);
  no(await add({ areas: ["everything"] }), 422, "invalid");
  ok(await add());
  assert.deepEqual((await get(`staff/${uid}`)).areas, ["orders"]);
  ok(await add({ role: "owner", areas: ["orders"] }));
  assert.deepEqual([(await get(`staff/${uid}`)).role, (await get(`staff/${uid}`)).areas], ["owner", []]);
  no(await act(owner, "staff.add", { email: owner.email, role: "staff", areas: ["orders"] }), 409, "yourself");
  no(await act(owner, "staff.remove", { uid: owner.uid }), 409, "yourself");
  ok(await act(owner, "staff.remove", { uid }));
  assert.match((await page(owner, "/admin/staff")).text, /Took away access from/);
});

test("a quotation reaches the customer, who alone can approve it", async () => {
  const customer = await person();
  const { id } = await enquiry({ customerUid: customer.uid });
  ok(await act(staff.enquiries, "quotation.send", quote(id)));
  const saved = await get(`enquiries/${id}/quotations/q1`);
  assert.deepEqual([saved.total, saved.advance, saved.status, saved.number, saved.message], [15000, 5000, "sent", 1, null]);
  assert.equal((await get(`enquiries/${id}`)).status, "quoted");
  assert.match((await page(customer, `/account/enquiries/${id}`)).text, /₹15,000/);
  no(await act(owner, "enquiry.status", { enquiry: id, to: "approved" }), 422, "invalid");

  ok(await act(staff.enquiries, "quotation.send", quote(id, { replaces: "q1", advance: "0" })));
  assert.equal((await get(`enquiries/${id}/quotations/q1`)).status, "replaced");
  const address = { name: "Asha Sample", phone: "98765 43210", line1: "12 Sample Street", line2: "", city: "Delhi", state: "Delhi", pincode: "110001" };
  const approve = (quotation) => call("POST", "/api/account/quotation", { answer: "approve", enquiry: id, quotation, total: 15000, address, agreed: true }, { cookie: customer.cookie });
  assert.notEqual((await approve("q1")).status, 200);
  ok(await approve("q2"));
  assert.equal((await get(`orders/${id}`)).stage, "confirmed");
  no(await act(staff.enquiries, "quotation.send", quote(id, { replaces: "q2" })), 409, "changed");
  no(await act(staff.enquiries, "enquiry.status", { enquiry: id, to: "closed" }), 409, "changed");
});

test("two colleagues cannot both send a quotation, and mistakes in it are named", async () => {
  const { id } = await enquiry();
  const results = await Promise.all([1, 2, 3].map(() => act(owner, "quotation.send", quote(id))));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
  assert.equal((await db.collection(`enquiries/${id}/quotations`).get()).size, 1);

  const bad = await enquiry();
  const errors = async (change) => (await act(owner, "quotation.send", quote(bad.id, change))).errors;
  assert.ok((await errors({ advance: "15001" })).advance);
  assert.ok((await errors({ expectedBy: inDays(-1) })).expectedBy);
  assert.ok((await errors({ items: [{ label: "Silk", amount: "12.50" }] }))["items.0.amount"]);
  assert.ok((await errors({ items: [{ label: "Silk", amount: "-5" }] }))["items.0.amount"]);
  assert.ok((await errors({ items: [{ label: "Gift", amount: "0" }], advance: "0" })).form);
  assert.ok((await errors({ items: [] })).items);
  assert.equal((await get(`enquiries/${bad.id}`)).status, "new");
});

test("closing an enquiry ends its quotation, and it can be opened again", async () => {
  const { id } = await enquiry();
  await addQuotation(id, "q1");
  ok(await act(owner, "enquiry.status", { enquiry: id, to: "closed" }));
  assert.equal((await get(`enquiries/${id}/quotations/q1`)).status, "replaced");
  no(await act(owner, "quotation.send", quote(id, { replaces: "q1" })), 409, "changed");
  ok(await act(owner, "enquiry.status", { enquiry: id, to: "in-review" }));
  ok(await act(owner, "quotation.send", quote(id, { replaces: "q1" })));
  assert.equal((await get(`enquiries/${id}`)).quotationId, "q2");
});

test("an advance has to arrive before work starts, unless someone who handles money allows it", async () => {
  const { id } = await order({ stage: "awaiting-advance" });
  const start = { order: id, from: "awaiting-advance", to: "confirmed" };
  no(await act(staff.orders, "order.stage", start), 409, "advance-first");
  ok(await act(staff.money, "payment.add", pay(id, 3000)));
  assert.equal((await get(`orders/${id}`)).stage, "awaiting-advance");
  const rest = pay(id, "5,000");
  const twice = await Promise.all([act(staff.money, "payment.add", rest), act(staff.money, "payment.add", rest)]);
  assert.deepEqual(twice.map((r) => r.status), [200, 200]);
  assert.deepEqual([(await get(`orders/${id}`)).stage, (await get(`orders/${id}`)).paid], ["confirmed", 8000]);
  // Crossing out the payment stops the order again
  ok(await act(staff.money, "payment.void", { payment: rest.id, reason: "Wrong order" }));
  assert.deepEqual([(await get(`orders/${id}`)).stage, (await get(`orders/${id}`)).paid], ["awaiting-advance", 3000]);
  assert.equal((await get(`payments/${rest.id}`)).voided.reason, "Wrong order");
  ok(await act(staff.money, "payment.void", { payment: rest.id, reason: "Again" }));
  assert.equal((await get(`orders/${id}`)).paid, 3000);
  no(await act(staff.orders, "order.waive", { order: id }), 403, "not-allowed");
  ok(await act(staff.money, "order.waive", { order: id }));
  assert.equal((await get(`orders/${id}`)).stage, "confirmed");
});

test("payments stay within the total, and refunds within what was paid", async () => {
  const { id } = await order();
  no(await act(owner, "payment.add", pay(id, 21001)), 409, "too-much");
  no(await act(owner, "payment.add", pay(id, 1, { kind: "refund" })), 409, "refund-too-much");
  assert.ok((await act(owner, "payment.add", pay(id, 100, { paidOn: inDays(1) }))).errors.paidOn);
  assert.ok((await act(owner, "payment.add", pay(id, 0))).errors.amount);
  const race = await Promise.all([1, 2, 3].map(() => act(owner, "payment.add", pay(id, 15000))));
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409, 409]);
  ok(await act(owner, "payment.add", pay(id, 5000, { kind: "refund" })));
  assert.equal((await get(`orders/${id}`)).paid, 10000);
});

test("orders move step by step, and a stale screen changes nothing", async () => {
  const customer = await person();
  const { id, reference } = await order({ stage: "stitching", customerUid: customer.uid, paid: 21000 });
  await db.doc(`enquiries/${id}`).update({ customerUid: customer.uid });
  const move = (from, to) => act(staff.orders, "order.stage", { order: id, from, to });
  no(await move("cutting", "finishing"), 409, "changed");
  no(await move("stitching", "delivered"), 409, "changed");
  no(await move("stitching", "dispatched"), 409, "changed");
  no(await act(staff.orders, "order.dispatch", { order: id, method: "hand", courier: "", tracking: "" }), 409, "changed");
  ok(await move("stitching", "finishing"));
  ok(await move("finishing", "cutting"));
  assert.deepEqual((await get(`orders/${id}`)).history.map((h) => h.stage), ["confirmed", "cutting"]);
  no(await move("cutting", "ready"), 409, "quality-first");
  ok(await move("cutting", "quality-check"));
  no(await move("quality-check", "ready"), 409, "quality-first");
  ok(await act(staff.orders, "order.quality", passes(id)));
  assert.ok((await act(staff.orders, "order.dispatch", { order: id, method: "courier", courier: "", tracking: "" })).errors.courier);
  ok(await act(staff.orders, "order.dispatch", { order: id, method: "courier", courier: "Test Courier", tracking: "TRACK-99" }));
  const seen = (await page(customer, `/account/enquiries/${id}`)).text;
  assert.ok(seen.includes("Test Courier") && seen.includes("TRACK-99"));
  assert.ok(!(await call("POST", "/api/track", { reference, phone: "9876543210" })).text.includes("TRACK-99"));
  no(await act(staff.orders, "order.cancel", { order: id, reason: "Too late" }), 409, "changed");
  ok(await move("dispatched", "delivered"));
});

test("a cancelled order keeps its records, takes refunds only, and can be opened again", async () => {
  const customer = await person();
  const { id } = await order({ stage: "cutting", customerUid: customer.uid });
  await db.doc(`enquiries/${id}`).update({ customerUid: customer.uid });
  ok(await act(owner, "payment.add", pay(id, 8000)));
  assert.ok((await act(owner, "order.cancel", { order: id, reason: "" })).errors.reason);
  ok(await act(owner, "order.cancel", { order: id, reason: "SECRET-REASON" }));
  no(await act(owner, "payment.add", pay(id, 100)), 409, "changed");
  ok(await act(owner, "payment.add", pay(id, 8000, { kind: "refund" })));
  assert.ok(!(await page(customer, `/account/enquiries/${id}`)).text.includes("SECRET-REASON"));
  ok(await act(owner, "order.stage", { order: id, from: "cancelled", to: "confirmed" }));
  // The advance was given back, so it is needed again
  assert.equal((await get(`orders/${id}`)).stage, "awaiting-advance");
});

const texts = async (id) => (await db.collection("activity").where("about", "==", id).get()).docs.map((d) => d.data()).sort((a, b) => a.at.toMillis() - b.at.toMillis()).map((a) => `${a.name}: ${a.text}`);
const answer = (who, body) => call("POST", "/api/account/answer", body, { cookie: who?.cookie });

test("staff ask for more information, and only the customer or staff can answer", async () => {
  const customer = await person();
  const { id, reference } = await enquiry({ customerUid: customer.uid });
  assert.ok((await act(staff.enquiries, "enquiry.ask", { enquiry: id, question: "" })).errors.question);
  ok(await act(staff.enquiries, "enquiry.ask", { enquiry: id, question: "Which colour is your dupatta?" }));
  let saved = await get(`enquiries/${id}`);
  assert.equal(saved.status, "needs-info");
  const [question] = saved.questions;
  no(await act(staff.enquiries, "enquiry.ask", { enquiry: id, question: "And another one?" }), 409, "changed");
  assert.match((await page(customer, `/account/enquiries/${id}`)).text, /Which colour is your dupatta\?/);
  // Whoever tracks it with the mobile number learns that there is a question, not what it is
  const tracked = await call("POST", "/api/track", { reference, phone: "9876543210" });
  assert.ok(tracked.text.includes('"needsAnswer":"question"') && !tracked.text.includes("dupatta"));

  const reply = { enquiry: id, question: question.id, answer: "Bottle green" };
  no(await answer(null, reply), 401, "signed-out");
  no(await answer(await person(), reply), 404, "not-found");
  no(await answer(customer, { ...reply, question: "other" }), 404, "not-found");
  assert.equal((await answer(customer, { ...reply, answer: " " })).status, 422);
  for (const result of await Promise.all([1, 2, 3].map(() => answer(customer, reply)))) ok(result);
  saved = await get(`enquiries/${id}`);
  assert.deepEqual([saved.status, saved.questions.length, saved.questions[0].answer, saved.questions[0].answeredBy], ["in-review", 1, "Bottle green", "customer"]);
  no(await answer(customer, { ...reply, answer: "Red" }), 409, "changed");
  assert.match((await page(staff.enquiries, "/admin/enquiries?view=review")).text, /They answered your question/);

  // By phone: written down by staff and marked so. Or never answered.
  ok(await act(staff.enquiries, "enquiry.ask", { enquiry: id, question: "Do you want pockets?" }));
  ok(await act(staff.enquiries, "enquiry.answer", { enquiry: id, question: (await get(`enquiries/${id}`)).questions[1].id, answer: "Yes, two" }));
  assert.equal((await get(`enquiries/${id}`)).questions[1].answeredBy, "Staff enquiries");
  ok(await act(staff.enquiries, "enquiry.ask", { enquiry: id, question: "Anything else?" }));
  ok(await act(staff.enquiries, "enquiry.status", { enquiry: id, to: "in-review" }));
  assert.equal((await get(`enquiries/${id}`)).status, "in-review");
  assert.deepEqual((await texts(id)).filter((line) => line.startsWith("Customer")), [`Customer: Answered our question about ${reference}`]);
  assert.ok(!(await page(customer, `/account/enquiries/${id}`)).text.includes("Staff enquiries"), "no names of staff");
});

test("a quotation draft stays with staff until it is sent", async () => {
  const customer = await person();
  const { id } = await enquiry({ customerUid: customer.uid });
  const draft = { enquiry: id, seen: null, items: [{ label: "SECRET-DRAFT", amount: "9,5" }], advance: "", expectedBy: "", validUntil: "", message: "" };
  ok(await act(staff.enquiries, "quotation.draft", draft));
  const saved = await get(`enquiries/${id}`);
  assert.deepEqual([saved.status, saved.quotationDraft.items[0].amount], ["in-review", "9,5"]);
  no(await act(owner, "quotation.draft", draft), 409, "changed");
  assert.ok(!(await page(customer, `/account/enquiries/${id}`)).text.includes("SECRET-DRAFT"));
  assert.ok((await page(staff.enquiries, `/admin/enquiries/${id}`)).text.includes("SECRET-DRAFT"));
  assert.ok((await page(staff.enquiries, "/admin/quotations?view=drafts")).text.includes(id));
  ok(await act(owner, "quotation.draft", { ...draft, seen: saved.quotationDraft.at.toDate().toISOString() }));
  ok(await act(staff.enquiries, "quotation.send", quote(id)));
  assert.equal((await get(`enquiries/${id}`)).quotationDraft, undefined);
  ok(await act(staff.enquiries, "quotation.draft", draft));
  ok(await act(staff.enquiries, "quotation.discard", { enquiry: id }));
  assert.equal((await get(`enquiries/${id}`)).quotationDraft, undefined);
});

test("from the first message to the door, every step in order and every step noted", async () => {
  const customer = await person();
  const { id, reference } = await enquiry({ customerUid: customer.uid });
  ok(await act(staff.enquiries, "enquiry.status", { enquiry: id, to: "in-review" }));
  ok(await act(staff.enquiries, "quotation.send", quote(id)));
  // Staff cannot approve for the customer: there is no order until they do
  no(await act(owner, "order.stage", { order: id, from: "awaiting-advance", to: "confirmed" }), 404, "not-found");
  const address = { name: "Asha Sample", phone: "9876543210", line1: "12 Sample Street", line2: "", city: "Delhi", state: "Delhi", pincode: "110001" };
  ok(await call("POST", "/api/account/quotation", { answer: "approve", enquiry: id, quotation: "q1", total: 15000, address, agreed: true }, { cookie: customer.cookie }));
  no(await act(staff.orders, "order.stage", { order: id, from: "awaiting-advance", to: "cutting" }), 409, "advance-first");
  ok(await act(staff.money, "payment.add", pay(id, 5000)));
  const move = (from, to) => act(staff.orders, "order.stage", { order: id, from, to });
  for (const [from, to] of [["confirmed", "cutting"], ["cutting", "stitching"], ["stitching", "finishing"], ["finishing", "quality-check"]]) ok(await move(from, to));

  const again = { ...passes(id), result: "again", checks: { ...passes(id).checks, seams: false } };
  const missing = await act(staff.orders, "order.quality", again);
  assert.ok(missing.errors.note && missing.errors.backTo);
  assert.ok((await act(staff.orders, "order.quality", { ...again, result: "pass" })).errors["checks.seams"], "it cannot pass with a point open");
  no(await act(staff.orders, "order.dispatch", { order: id, method: "hand", courier: "", tracking: "" }), 409, "changed");
  ok(await act(staff.orders, "order.quality", { ...again, note: "The hem is loose", backTo: "stitching" }));
  assert.equal((await get(`orders/${id}`)).stage, "stitching");
  ok(await move("stitching", "quality-check"));
  ok(await act(staff.orders, "order.quality", passes(id)));
  no(await act(staff.orders, "order.quality", passes(id)), 409, "changed");

  // The balance comes before the door
  const send = () => act(staff.orders, "order.dispatch", { order: id, method: "hand", courier: "", tracking: "" });
  no(await send(), 409, "balance-first");
  assert.match((await page(customer, `/account/enquiries/${id}`)).text, /once the rest is paid/);
  no(await act(staff.orders, "order.release", { order: id, reason: "Trusted" }), 403, "not-allowed");
  ok(await act(staff.money, "payment.add", pay(id, 10000)));
  ok(await send());
  ok(await move("dispatched", "delivered"));

  const order = await get(`orders/${id}`);
  assert.deepEqual([order.stage, order.paid, order.quality.map((q) => q.passed)], ["delivered", 15000, [false, true]]);
  assert.deepEqual(await texts(id), [
    `Staff enquiries: Started reviewing ${reference}`,
    `Staff enquiries: Sent quotation 1 for ${reference}: ₹15,000`,
    `Customer: Approved quotation 1, ₹15,000, for ${reference}`,
    `Staff money: Recorded a payment of ₹5,000 for ${reference}`,
    `Staff orders: Moved ${reference} from Confirmed to Cutting`,
    `Staff orders: Moved ${reference} from Cutting to Stitching`,
    `Staff orders: Moved ${reference} from Stitching to Finishing`,
    `Staff orders: Moved ${reference} from Finishing to Quality check`,
    `Staff orders: Sent ${reference} back to Stitching: The hem is loose`,
    `Staff orders: Moved ${reference} from Stitching to Quality check`,
    `Staff orders: Passed ${reference} in the quality check`,
    `Staff money: Recorded a payment of ₹10,000 for ${reference}`,
    `Staff orders: Sent ${reference}: delivered by afsaira`,
    `Staff orders: Moved ${reference} from On its way to Delivered`,
  ]);
  assert.match((await page(staff.money, `/admin/orders/${id}`)).text, /The hem is loose/);
  assert.ok(!(await page(customer, `/account/enquiries/${id}`)).text.includes("hem is loose"));
});

test("only money staff can let an outfit leave unpaid, with a reason, and it stays due", async () => {
  const { id } = await order({ stage: "ready", paid: 8000 });
  assert.ok((await act(staff.money, "order.release", { order: id, reason: "" })).errors.reason);
  ok(await act(staff.money, "order.release", { order: id, reason: "Pays when they collect it" }));
  ok(await act(staff.orders, "order.dispatch", { order: id, method: "pickup", courier: "", tracking: "" }));
  assert.ok((await page(staff.money, "/admin/payments")).text.includes(`/admin/orders/${id}`));
  no(await act(staff.money, "order.release", { order: id, reason: "Again" }), 409, "changed");
});

test("customers are found by mobile number or email", async () => {
  const phone = `+9197${String(Date.now()).slice(-8)}`;
  const { id } = await enquiry({ phone });
  const customer = await person({ name: "Findable Person" });
  const search = async (q) => (await page(staff.enquiries, `/admin/customers?q=${encodeURIComponent(q)}`)).text;
  assert.ok((await search(phone.slice(3))).includes(`guest-${id}`));
  assert.ok((await search(customer.email.toUpperCase())).includes(`/admin/customers/${customer.uid}`));
  assert.match(await search("nobody@example.com"), /Nobody found/);
});

async function booking(change = {}, cookie) {
  const body = bookingBody({ ...homeAnswers, ...anySlot(), name: "Asha Sample", phone: `97${String(Date.now()).slice(-6)}${10 + Math.floor(Math.random() * 90)}`, ...change });
  const result = await call("POST", "/api/stitching/bookings", body, { cookie });
  assert.equal(result.status, 201, result.text);
  return { id: body.id, reference: result.reference, ...body.answers };
}
const holders = async (type, { date, time }) => (await get(`slots/${type}_${date}_${time.replace(":", "")}`))?.holders ?? [];

test("an appointment counts only once staff confirm it, and its time is held for one customer", async () => {
  const customer = await person();
  const visit = await booking({}, customer.cookie);
  const change = (name, data = {}, who = staff.enquiries) => act(who, `appointment.${name}`, { appointment: visit.id, ...data });
  assert.equal((await get(`appointments/${visit.id}`)).status, "requested");
  no(await change("finish", { to: "completed" }), 409, "changed");
  assert.ok((await change("confirm", { date: visit.date, time: "25:00" })).errors.time);
  ok(await change("confirm", { date: visit.date, time: visit.time }));
  ok(await change("confirm", { date: visit.date, time: visit.time }));
  let saved = await get(`appointments/${visit.id}`);
  assert.deepEqual([saved.status, saved.confirmed], ["confirmed", { date: visit.date, time: visit.time, place: "12 Sample Street, Near the metro, Noida, 201301" }]);
  assert.match((await page(customer, "/account/appointments")).text, /Confirmed/);

  // Another time: it is held at once, and becomes the appointment only when the customer accepts
  const other = anySlot();
  ok(await change("propose", { ...other, note: "Our tailor is away" }));
  saved = await get(`appointments/${visit.id}`);
  assert.deepEqual([saved.status, saved.confirmed.date, saved.proposed.date], ["reschedule", visit.date, other.date]);
  assert.ok((await holders("home", other)).includes(visit.id) && !(await holders("home", visit)).includes(visit.id));
  assert.match((await page(customer, "/account/appointments")).text, /Our tailor is away/);
  ok(await call("PATCH", `/api/stitching/bookings/${visit.id}`, { answer: "accept" }, { cookie: customer.cookie }));
  saved = await get(`appointments/${visit.id}`);
  assert.deepEqual([saved.status, saved.confirmed.date, saved.confirmed.time, saved.proposed], ["confirmed", other.date, other.time, null]);

  // The customer asks to move it: staff have to agree again
  const third = anySlot();
  ok(await call("PATCH", `/api/stitching/bookings/${visit.id}`, { answer: "move", ...third }, { cookie: customer.cookie }));
  assert.equal((await get(`appointments/${visit.id}`)).status, "reschedule");
  assert.ok((await page(staff.enquiries, "/admin/appointments?type=home")).text.includes(visit.reference));
  assert.ok(!(await page(staff.enquiries, "/admin/appointments?type=store")).text.includes(visit.reference));
  ok(await change("confirm", third));
  ok(await change("finish", { to: "completed" }));
  no(await change("finish", { to: "cancelled" }), 409, "changed");
  no(await change("confirm", third), 409, "changed");
});

test("a full time cannot be confirmed or proposed, and a store visit needs the store's address", async () => {
  const visit = await booking({ visit: "store", line1: "", line2: "", city: "", pincode: "" });
  const full = anySlot();
  await db.doc(`slots/store_${full.date}_${full.time.replace(":", "")}`).set({ type: "store", ...full, holders: Array.from({ length: 20 }, (_, i) => `x${i}`), expiresAt: new Date(Date.now() + 864e7) });
  for (const name of ["confirm", "propose"]) no(await act(staff.enquiries, `appointment.${name}`, { appointment: visit.id, ...full, ...(name === "propose" && { note: "" }) }), 409, "slot-taken");
  assert.ok((await holders("store", visit)).includes(visit.id), "the time asked for is still theirs");
  ok(await act(staff.enquiries, "appointment.confirm", { appointment: visit.id, date: visit.date, time: visit.time }));
  assert.equal((await get(`appointments/${visit.id}`)).confirmed.place, "Sample Market, New Delhi 110001");
  ok(await act(staff.enquiries, "appointment.finish", { appointment: visit.id, to: "cancelled" }));
  assert.ok(!(await holders("store", visit)).includes(visit.id), "cancelling frees the time");
  // Email is not connected here, so nothing claims to have been sent
  const kept = (await db.collection("messages").where("about.id", "==", visit.id).get()).docs;
  assert.ok(kept.length > 0 && kept.every((one) => one.get("status") === "unset" && one.get("problem")), "each message says why it was not sent");
});

test("questions from the contact page are answered, opened again, and deleted only by the owner", async () => {
  const id = randomUUID();
  assert.equal((await call("POST", "/api/contact", { id, name: "Curious Person", phone: "", email: "curious@example.com", text: `Question ${id}`, consent: true, company: "" })).status, 201);
  assert.ok((await page(staff.enquiries, "/admin/questions")).text.includes(id));
  ok(await act(staff.enquiries, "question.done", { question: id, done: true }));
  assert.ok(!(await page(staff.enquiries, "/admin/questions")).text.includes(`Question ${id}`));
  assert.ok((await page(staff.enquiries, "/admin/questions?show=answered")).text.includes(`Question ${id}`));
  no(await act(staff.enquiries, "question.remove", { question: id }), 403, "not-allowed");
  ok(await act(owner, "question.remove", { question: id }));
  assert.equal(await get(`questions/${id}`), undefined);
});

test("settings are checked, kept, and shown to visitors", async () => {
  const store = { phone: "98765", whatsapp: "", email: "", address: "Sample Market, New Delhi 110001", hours: "Monday to Saturday, 11 to 7", instagram: "", map: "" };
  assert.ok((await act(owner, "settings.store", store)).errors.phone);
  assert.ok((await act(owner, "settings.store", { ...store, phone: "", instagram: "https://evil.example/x" })).errors.instagram);
  ok(await act(owner, "settings.store", { ...store, phone: "" }));
  assert.deepEqual((await get("settings/store")).values, { phone: null, whatsapp: null, email: null, address: store.address, hours: store.hours, instagram: null, map: null });
  assert.ok((await call("GET", "/contact")).text.includes("Sample Market"));

  assert.equal((await act(owner, "settings.areas", { areas: [{ name: "Delhi NCR", pins: ["0"] }] })).status, 422);
  assert.equal((await act(staff.enquiries, "settings.booking", { ...(await get("settings/booking")).values, daysAhead: 500 })).status, 422);
  ok(await act(staff.enquiries, "settings.booking", (await get("settings/booking")).values));
  assert.ok((await act(staff.website, "settings.gallery", { rotate: true, seconds: 1 })).errors.seconds);
  ok(await act(staff.website, "settings.gallery", { rotate: false, seconds: 9 }));

  const sections = ["categories", "featured", "bridal", "craft", "bespoke", "gallery", "testimonials"].map((id) => ({ id, on: id !== "craft" }));
  const homepage = { eyebrow: "The Art of Personalized Fashion", headline: "Elegance,", headlineEnd: "Tailored to You.", text: "A new line for the test.", banner: { on: true, text: "Festive edit is here", label: "See it", href: "/shop/festive" }, sections };
  assert.equal((await act(staff.website, "settings.homepage", { ...homepage, banner: { ...homepage.banner, href: "https://evil.example" } })).status, 422);
  assert.equal((await act(staff.website, "settings.homepage", { ...homepage, sections: sections.slice(1) })).status, 422);
  ok(await act(staff.website, "settings.homepage", homepage));
  const home = (await call("GET", "/")).text;
  assert.ok(home.includes("A new line for the test.") && home.includes("Festive edit is here"));
  ok(await act(staff.website, "settings.homepage", { ...homepage, banner: { ...homepage.banner, on: false }, sections: sections.map((s) => ({ ...s, on: true })) }));
  assert.ok(!(await call("GET", "/")).text.includes("Festive edit is here"));
});

test("a film goes to the homepage only when storage really has it", async () => {
  assert.equal((await call("POST", "/api/admin/film", {}, { cookie: staff.orders.cookie })).status, 403);
  const ticket = await call("POST", "/api/admin/film", {}, { cookie: staff.website.cookie });
  assert.equal(ticket.status, 200);
  assert.ok(!ticket.text.includes("test-secret"));
  no(await act(staff.website, "homepage.film", { shape: "wide", publicId: "afsaira/film/not-there" }), 409, "film-missing");
  assert.equal((await act(staff.website, "homepage.film", { shape: "wide", publicId: "elsewhere/film" })).status, 422);
});

test("private pictures open only for staff who need them", async () => {
  const { id } = await enquiry({ pictures: [{ publicId: `afsaira/enquiries/x/0`, format: "jpg" }] });
  const path = `/api/admin/pictures/${id}/0`;
  const status = async (who, at = path) => (await page(who, at)).status;
  assert.deepEqual([await status(null), await status(await person()), await status(staff.website), await status(staff.money)], [401, 403, 403, 403]);
  assert.deepEqual([await status(staff.enquiries), await status(staff.orders), await status(owner, `/api/admin/pictures/${id}/7`)], [302, 302, 404]);
});

test("lists and searches find records, and customer pages keep numbers out of addresses", async () => {
  const phone = `+9198${String(Date.now()).slice(-8)}`;
  const { id, reference } = await enquiry({ phone });
  for (const q of [reference, reference.slice(3).toLowerCase(), phone.slice(3), phone]) {
    assert.ok((await page(owner, `/admin/enquiries?q=${encodeURIComponent(q)}`)).text.includes(id), q);
  }
  // A reference may itself begin with AF, and is found with and without the AF in front
  const twice = `AF-AF${reference.slice(5)}`;
  await db.doc(`enquiries/${id}`).update({ reference: twice });
  for (const q of [twice, twice.slice(3).toLowerCase(), twice.replace("-", " ")]) {
    assert.ok((await page(owner, `/admin/enquiries?q=${encodeURIComponent(q)}`)).text.includes(id), q);
    assert.equal((await call("POST", "/api/track", { reference: q, phone })).status, 200, q);
  }
  assert.ok((await page(owner, "/admin/enquiries?q=nothing&view=__proto__&after=../x")).text.includes("Nothing found"));
  const guests = (await page(owner, "/admin/customers?view=guests")).text;
  assert.ok(guests.includes(`/admin/customers/guest-${id}`) && !guests.includes(`customers/${phone}`));
});

test("the payments file is for money staff and cannot carry formulas", async () => {
  const { id, reference } = await order();
  ok(await act(owner, "payment.add", pay(id, 4321, { note: '=HYPERLINK("x")' })));
  assert.equal((await page(staff.orders, "/api/admin/payments.csv")).status, 403);
  assert.equal((await page(null, "/api/admin/payments.csv")).status, 401);
  const file = await page(staff.money, `/api/admin/payments.csv?since=${inDays(-1)}`);
  const line = file.text.split("\r\n").find((l) => l.includes(reference));
  assert.ok(line.includes('"4321"') && line.includes(`"'=HYPERLINK(""x"")"`), line);
  // The report adds up exactly what the payments say. Other test files record payments at the same moment, so look again
  const agrees = async () => {
    const all = (await db.collection("payments").get()).docs.map((d) => d.data()).filter((p) => !p.voided && p.byUid !== "sample");
    const total = all.reduce((sum, p) => sum + (p.kind === "received" ? p.amount : -p.amount), 0);
    return (await page(staff.money, "/admin/reports")).text.includes(`₹${total.toLocaleString("en-IN")}`);
  };
  let right = false;
  for (let i = 0; i < 10 && !right; i++) right = await agrees();
  assert.ok(right);
});

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
const upload = (who, details, bytes = jpeg) => {
  const form = new FormData();
  form.set("details", JSON.stringify(details));
  form.set("picture", new Blob([bytes], { type: "image/jpeg" }), "p.jpg");
  return call("POST", "/api/admin/showcase", form, { cookie: who?.cookie });
};

test("gallery pictures reach visitors only once published", async () => {
  const id = randomUUID();
  const caption = `Test sari ${id.slice(0, 6)}`;
  const details = { kind: "gallery", id, permission: true, details: { caption, occasion: "Bridal" } };
  assert.equal((await upload(null, details)).status, 401);
  assert.equal((await upload(staff.orders, details)).status, 403);
  assert.ok((await upload(staff.website, { ...details, permission: false })).errors.permission);
  assert.ok((await upload(staff.website, details, Buffer.from("<svg onload=alert(1)>"))).errors.picture);
  assert.equal(cloud.uploads.has(`afsaira/gallery/${id}`), false);
  assert.equal((await upload(staff.website, details)).status, 201);
  assert.equal((await upload(staff.website, details)).status, 201);
  const visitors = async (path) => (await call("GET", path)).text;
  assert.ok(!(await visitors("/gallery")).includes(caption));
  ok(await act(staff.website, "showcase.publish", { kind: "gallery", item: id, published: true }));
  assert.ok((await visitors("/gallery")).includes(caption));
  assert.ok((await visitors("/")).includes(caption));
  ok(await act(staff.website, "gallery.edit", { item: id, details: { caption: `${caption} two`, occasion: "Festive" } }));
  assert.ok((await visitors("/gallery")).includes(`${caption} two`));
  ok(await act(staff.website, "showcase.remove", { kind: "gallery", item: id }));
  assert.ok(!(await visitors("/gallery")).includes(caption));
  assert.ok(cloud.removed.includes(`afsaira/gallery/${id}`));
});

test("a sample piece can be put on sale to try the shop, and says so", async () => {
  const id = randomUUID();
  const form = new FormData();
  form.set("details", JSON.stringify({
    id, permission: false, trial: true, published: true, stock: { "M|": "3" }, pictures: [{ id: randomUUID(), view: "front", colour: "", alt: "" }],
    details: { name: `Trial suit ${id.slice(0, 6)}`, text: "A stock photograph.", description: "", fabric: "", care: "", categories: ["salwar-suits"], garment: "suit", price: "1999", salePrice: "", sizes: ["M"], colours: [], featured: false, isNew: false },
  }));
  form.append("pictures", new Blob([jpeg], { type: "image/jpeg" }), "a.jpg");
  assert.equal((await call("POST", "/api/products", form, { cookie: staff.website.cookie })).status, 201);
  const { product } = await call("GET", `/api/products/${id}`).then(({ text }) => JSON.parse(text));
  assert.deepEqual([product.trial, product.price, product.stock], [true, 1999, { "M|": 3 }]);
  assert.equal((await get(`products/${id}`)).permission, false);
  await call("DELETE", `/api/products/${id}`, undefined, { cookie: staff.website.cookie });
  assert.equal(await get(`products/${id}`), undefined);
});

test("a product is built up by staff, and visitors see only what is published", async () => {
  const id = randomUUID();
  const name = `Test kurti ${id.slice(0, 6)}`;
  const details = { name, text: "Block print on soft cotton.", description: "Knee length.", fabric: "Cotton", care: "", categories: ["kurtis", "festive"], garment: "kurti", price: "4,500", salePrice: "", sizes: ["S", "M"], colours: [{ name: "Deep Red", swatch: "#8a1020" }], featured: true, isNew: true };
  const first = randomUUID();
  const make = async (who, change = {}, words = {}, bytes = jpeg) => {
    const form = new FormData();
    form.set("details", JSON.stringify({ id, permission: true, published: false, details: { ...details, ...words }, stock: { "S|deep-red": "2" }, pictures: [{ id: first, view: "front", colour: "", alt: "" }], ...change }));
    form.append("pictures", new Blob([bytes], { type: "image/jpeg" }), "a.jpg");
    return call("POST", "/api/products", form, { cookie: who?.cookie });
  };
  assert.deepEqual([(await make(null)).status, (await make(await person())).status, (await make(staff.orders)).status], [401, 403, 403]);
  for (const [change, words, field] of [[{}, { price: "cheap" }, "details.price"], [{ published: true }, { price: "" }, "details.price"], [{ permission: false }, {}, "permission"], [{ stock: { "S|deep-red": "-1" } }, {}, "stock.S|deep-red"]]) {
    const wrong = await make(staff.website, change, words);
    assert.equal(wrong.status, 422, wrong.text);
    assert.ok(wrong.errors[field], `${field}: ${wrong.text}`);
  }
  assert.ok((await make(staff.website, { trial: true })).errors.permission, "a trial piece is never said to be AFSAIRA's own work");
  assert.ok((await make(staff.website, {}, {}, Buffer.from("<svg onload=alert(1)>"))).status >= 400);
  assert.equal((await make(staff.website, {}, { categories: ["nowhere-at-all"] })).code, "no-category");
  assert.equal(await get(`products/${id}`), undefined, "nothing is kept of a refused product");
  assert.equal((await make(staff.website)).status, 201);
  assert.equal((await make(staff.website)).status, 201, "sent twice it is still one product");
  assert.deepEqual([(await get(`products/${id}`)).price, (await get(`products/${id}`)).stock], [4500, { "S|deep-red": 2, "M|deep-red": 0 }]);
  const { slug } = await get(`products/${id}`);
  const visitors = async (path) => (await call("GET", path)).text;
  assert.equal((await call("GET", `/product/${slug}`)).status, 404);
  assert.equal((await call("GET", `/api/products/${id}`)).status, 404, "the API does not show it either");

  const edit = async (change = {}) => refresh(staff.website, await call("PUT", `/api/products/${id}`, { ...details, ...change }, { cookie: staff.website.cookie }));
  assert.ok((await edit({ price: "cheap" })).errors.price);
  assert.ok((await edit({ salePrice: "5000" })).errors.salePrice);
  assert.ok((await edit({ colours: [details.colours[0], details.colours[0]] })).errors.colours);
  ok(await edit({ sizes: ["S", "M", "L"] }));
  assert.deepEqual((await get(`products/${id}`)).stock, { "S|deep-red": 2, "M|deep-red": 0, "L|deep-red": 0 }, "a new size has nothing in stock until somebody counts it");
  ok(await edit());

  const count = (counts) => act(staff.website, "products.stock", { item: id, counts });
  ok(await count({ "S|deep-red": { seen: 2, count: "3" } }));
  no(await count({ "S|deep-red": { seen: 0, count: "9" } }), 409, "stock-moved");
  assert.equal((await count({ "S|deep-red": { seen: 3, count: "-1" } })).status, 422);
  const back = randomUUID();
  assert.equal((await upload(staff.website, { kind: "picture", id: back, permission: true, product: id, details: { view: "back", colour: "deep-red", alt: "" } })).status, 201);
  ok(await act(staff.website, "picture.order", { item: id, order: [back, first] }));
  ok(await act(staff.website, "picture.order", { item: id, order: [first, back] }));
  ok(await act(owner, "showcase.publish", { kind: "products", item: id, published: true }));
  assert.ok((await visitors("/shop/kurtis")).includes(name) && (await visitors("/shop/festive")).includes(name) && (await visitors("/shop/new-arrivals")).includes(name));
  // The whole shop travels with the page for its filters, so look at what is drawn
  assert.ok(!(await visitors("/shop/girls")).replace(/<script.*?<\/script>/gs, "").includes(name));
  const product = await visitors(`/product/${slug}`);
  assert.ok(product.includes("4,500") && product.includes("Knee length.") && product.includes("Deep Red"));

  // Taking a size away takes its count with it, and the others stay
  ok(await edit({ sizes: ["S"], salePrice: "3900" }));
  assert.deepEqual((await get(`products/${id}`)).stock, { "S|deep-red": 3 });
  assert.ok((await visitors(`/product/${slug}`)).includes("3,900"));
  ok(await act(staff.website, "picture.remove", { item: id, picture: back }));
  no(await act(staff.website, "picture.remove", { item: id, picture: first }), 409, "last-picture");
  assert.equal((await call("DELETE", `/api/products/${id}`, undefined, { cookie: staff.orders.cookie })).status, 403);
  ok(await refresh(staff.website, await call("DELETE", `/api/products/${id}`, undefined, { cookie: staff.website.cookie })));
  assert.ok(!(await visitors("/shop/kurtis")).includes(name));
  assert.equal((await call("GET", `/product/${slug}`)).status, 404);
});

test("staff add, change, order and remove categories, and visitors see them", async () => {
  const cookie = staff.website.cookie;
  const name = `Kaftans ${randomUUID().slice(0, 5)}`;
  const id = name.toLowerCase().replace(" ", "-");
  assert.equal((await call("POST", "/api/categories", { name, text: "Loose and light.", shown: true }, { cookie: staff.orders.cookie })).status, 403);
  assert.ok((await call("POST", "/api/categories", { name: "", text: "" }, { cookie })).errors.name);
  assert.equal((await call("POST", "/api/categories", { name, text: "Loose and light.", shown: true }, { cookie })).status, 201);
  no(await call("POST", "/api/categories", { name: name.toUpperCase(), text: "Again.", shown: true }, { cookie }), 409, "category-exists");
  await call("POST", "/refresh", {}, { cookie });
  assert.ok((await call("GET", "/api/categories")).categories.some((one) => one.id === id));
  assert.match((await call("GET", `/shop/${id}`)).text, new RegExp(name));
  const product = randomUUID();
  await addProduct(product, { categories: [id] });
  no(await call("DELETE", `/api/categories/${id}`, undefined, { cookie }), 409, "category-in-use");
  await db.doc(`products/${product}`).delete();
  no(await call("DELETE", "/api/categories/kurtis", undefined, { cookie }), 409, "category-built-in");
  ok(await refresh(staff.website, await call("DELETE", `/api/categories/${id}`, undefined, { cookie })));
  assert.equal((await call("GET", `/shop/${id}`)).status, 404);
});

test("a new booking and a new order are announced to the right staff, also without any email service", async () => {
  const visit = await booking();
  const seen = async (who, all = "") => (await call("GET", `/api/admin/notifications${all}`, undefined, { cookie: who.cookie })).notifications;
  const mine = (await seen(staff.enquiries)).filter((one) => JSON.stringify(one).includes(visit.reference));
  assert.equal(mine.length, 1);
  assert.ok(!JSON.stringify(await seen(staff.website)).includes(visit.reference), "not for those who may not open it");
  ok(await act(staff.enquiries, "alert.seen", { alert: mine[0].id }));
  assert.ok(!JSON.stringify(await seen(staff.enquiries, "?unseen=true")).includes(visit.reference));
});

test("payments, couriers and webhooks are closed until they are set up", async () => {
  const { id } = await order({ stage: "ready" });
  no(await call("POST", "/api/payments", { order: id, amount: 100 }, { cookie: owner.cookie }), 503, "closed");
  no(await call("POST", "/api/payments/confirm", { order: id }, { cookie: owner.cookie }), 503, "closed");
  no(await call("POST", "/api/account/whatsapp", { enquiry: id, on: true }, { cookie: owner.cookie }), 503, "closed");
  assert.equal((await call("POST", "/api/hooks/payments", {})).status, 404);
  for (const hook of ["parcels", "whatsapp"]) assert.equal((await call("POST", `/api/hooks/${hook}`, {})).status, 401);
  assert.equal((await call("GET", "/api/cron", undefined, { headers: { Authorization: "Bearer " } })).status, 401);
  no(await act(staff.orders, "parcel.quote", { order: id, weight: "1", length: "30", breadth: "20", height: "5", ewaybill: "" }), 409, "courier");
  assert.equal((await db.collection("messages").where("about.id", "==", id).get()).size, 0);
  const setup = await page(owner, "/admin/setup");
  assert.match(setup.text, /RAZORPAY_KEY_ID/);
});

/** An enquiry with everything that can hang on one: pictures, figures, a visit, a message and a quotation. */
async function fullEnquiry(customerUid = null, change = {}) {
  const id = randomUUID();
  const reference = newReference();
  const publicId = `afsaira/enquiries/${randomUUID()}`;
  await addEnquiry(id, {
    reference, customerUid, pictures: [{ publicId, format: "jpg" }], staffNote: "Calls after six", instructions: "Private wish",
    measured: { unit: "in", values: { bust: 36.5 }, note: "Checked", at: new Date(), by: "Sample Staff" },
    questions: [{ id: "q", text: "Which red?", askedAt: new Date(), askedBy: "Sample Staff", answer: "Private answer", answeredAt: new Date(), answeredBy: "customer" }], ...change,
  });
  await Promise.all([
    addMeasurements(id, { customerUid, reference, values: { bust: 36 } }),
    addQuotation(id, "q1", { status: change.status === "approved" ? "approved" : "declined", response: { note: "Private reply", at: new Date(), by: "x" } }),
    db.doc(`appointments/${id}`).set({ customerUid, enquiryId: id, reference, purpose: "measurement", preferredDate: inDays(5), preferredTime: "morning", customer: { name: "Asha Sample", phone: "+919876543210" }, status: "requested", createdAt: new Date() }),
    db.collection("uploads").add({ publicId, usedBy: id, expiresAt: null }),
    db.collection("messages").add({ about: { kind: "enquiry", id, uid: customerUid }, reference, status: "sent", createdAt: new Date(), nextAt: new Date() }),
    db.collection("enquiryKeys").add({ enquiryId: id, expiresAt: new Date(Date.now() + 864e5) }),
  ]);
  return { id, reference, publicId };
}
const count = async (collection, field, value) => (await db.collection(collection).where(field, "==", value).get()).size;
const leftOf = async (id) =>
  [await count("measurements", "enquiryId", id), await count("uploads", "usedBy", id), await count("messages", "about.id", id), await count("enquiryKeys", "enquiryId", id), (await db.doc(`appointments/${id}`).get()).exists ? 1 : 0];

test("the owner can delete an enquiry with everything that belongs to it", async () => {
  const mine = await fullEnquiry();
  const other = await fullEnquiry();
  no(await act(staff.enquiries, "privacy.erase", { enquiry: mine.id }), 403, "not-allowed");
  assert.ok(!(await page(staff.enquiries, `/admin/enquiries/${mine.id}`)).text.includes("Delete this request"));
  assert.match((await page(owner, `/admin/enquiries/${mine.id}`)).text, /Delete this request/);

  // Storage does not answer: nothing is lost, and the next try finishes it
  cloud.failing = true;
  assert.equal((await act(owner, "privacy.erase", { enquiry: mine.id })).status, 502);
  cloud.failing = false;
  assert.ok(await get(`enquiries/${mine.id}`));

  ok(await act(owner, "privacy.erase", { enquiry: mine.id }));
  assert.ok(cloud.removed.includes(mine.publicId) && !cloud.removed.includes(other.publicId));
  assert.equal(await get(`enquiries/${mine.id}`), undefined);
  assert.equal((await db.collection(`enquiries/${mine.id}/quotations`).get()).size, 0);
  assert.deepEqual(await leftOf(mine.id), [0, 0, 0, 0, 0]);
  assert.deepEqual(await leftOf(other.id), [1, 1, 1, 1, 1]);
  assert.ok(await get(`enquiries/${other.id}`));
  const [note] = (await db.collection("activity").where("about", "==", mine.id).get()).docs;
  assert.match(note.get("text"), new RegExp(`Deleted .* ${mine.reference}`));
  assert.ok(!note.get("text").includes("Asha"));
  no(await act(owner, "privacy.erase", { enquiry: mine.id }), 404, "not-found");
});

test("an order in progress is not touched, and a finished one keeps only what accounts need", async () => {
  const mine = await fullEnquiry(null, { status: "approved", quotationId: "q1" });
  await addOrder(mine.id, { customerUid: null, reference: mine.reference, stage: "stitching", staffNote: "Private", whatsapp: true });
  await addPayment(mine.id, mine.reference);
  no(await act(owner, "privacy.erase", { enquiry: mine.id }), 409, "order-open");
  assert.ok(!cloud.removed.includes(mine.publicId));
  assert.deepEqual(await leftOf(mine.id), [1, 1, 1, 1, 1]);

  await db.doc(`orders/${mine.id}`).update({ stage: "cancelled" });
  ok(await act(owner, "privacy.erase", { enquiry: mine.id }));
  assert.ok(cloud.removed.includes(mine.publicId));
  assert.deepEqual(await leftOf(mine.id), [0, 0, 0, 0, 0]);
  const kept = JSON.stringify([await get(`enquiries/${mine.id}`), await get(`enquiries/${mine.id}/quotations/q1`), await get(`orders/${mine.id}`)]);
  assert.ok(!/Private|Calls after six|Which red|"bust"|round neck|gold thread/.test(kept), kept);
  const order = await get(`orders/${mine.id}`);
  assert.deepEqual([order.total, order.paid, order.contact.name, order.whatsapp], [21000, 8000, "Asha Sample", false]);
  assert.equal(await count("payments", "order", mine.id), 1);

  // The pages still open, and nobody can start work again without the design
  for (const path of [`/admin/orders/${mine.id}`, `/admin/enquiries/${mine.id}`]) assert.equal((await page(owner, path)).status, 200, path);
  no(await act(owner, "order.stage", { order: mine.id, from: "cancelled", to: "confirmed" }), 409, "erased");
});

test("closing an account deletes it, keeps finished orders and ends the sign-in", async () => {
  const customer = await person({ name: "Leaving Customer" });
  const open = await fullEnquiry(customer.uid);
  const done = await fullEnquiry(customer.uid, { status: "approved", quotationId: "q1" });
  await addOrder(done.id, { customerUid: customer.uid, reference: done.reference, stage: "dispatched" });
  const visitId = randomUUID();
  await db.doc(`appointments/${visitId}`).set({ customerUid: customer.uid, enquiryId: null, reference: null, purpose: "fitting", preferredDate: inDays(5), preferredTime: "morning", customer: { name: "Leaving", phone: "+919876543210" }, status: "requested", createdAt: new Date() });
  const close = (who = owner, uid = customer.uid) => act(who, "privacy.close", { customer: uid });

  no(await close(staff.enquiries), 403, "not-allowed");
  no(await close(), 409, "order-open");
  no(await close(owner, owner.uid), 409, "yourself");
  no(await close(owner, staff.orders.uid), 409, "is-staff");
  assert.equal((await page(customer, "/account")).status, 200);

  await db.doc(`orders/${done.id}`).update({ stage: "delivered" });
  assert.match((await page(owner, `/admin/customers/${customer.uid}`)).text, /Close this account/);
  ok(await close());
  assert.equal((await page(customer, "/account")).status, 307);
  await assert.rejects(auth.getUser(customer.uid), { code: "auth/user-not-found" });
  assert.equal(await get(`customers/${customer.uid}`), undefined);
  assert.equal(await get(`enquiries/${open.id}`), undefined);
  assert.equal(await get(`appointments/${visitId}`), undefined);
  assert.deepEqual([(await get(`orders/${done.id}`)).customerUid, (await get(`enquiries/${done.id}`)).customerUid], [null, null]);
  for (const collection of ["measurements", "appointments", "enquiries", "orders"]) assert.equal(await count(collection, "customerUid", customer.uid), 0, collection);
  assert.ok(cloud.removed.includes(open.publicId) && cloud.removed.includes(done.publicId));
  no(await close(), 404, "not-found");
});
