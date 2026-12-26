// Online payments, messages and couriers, against the built website with local
// emulators and stand-ins for every outside service. Run with: npm run test:backend
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { newReference, visit } from "./support/client.mjs";
import { cloudinaryUrl, startCloudinary } from "./support/cloudinary.mjs";
import { addEnquiry, addOrder, addQuotation, addStaff, db, inDays } from "./support/sample.mjs";
import { cronSecret, parcelKey, razorpay, serviceEnv, signed, startServices, whatsapp } from "./support/services.mjs";
import { startSite } from "./support/site.mjs";

const PORT = 3167;
const site = `http://localhost:${PORT}`;
const { call, person } = visit(site);
let world, cloud, server, owner, helper, customer;

before(async () => {
  [cloud, world] = await Promise.all([startCloudinary(3166), startServices(3165)]);
  server = await startSite(PORT, {
    ENQUIRIES_OPEN: "true", ACCOUNTS_OPEN: "true", FIREBASE_PROJECT_ID: process.env.GCLOUD_PROJECT ?? "demo-afsaira", FIREBASE_WEB_API_KEY: "test-key", CLOUDINARY_URL: cloudinaryUrl(3166), ...serviceEnv(3165),
  });
  owner = await person({ name: "Test Owner" });
  await addStaff(owner.uid, { role: "owner", name: "Test Owner", email: owner.email });
  helper = await person({ name: "Website Staff" });
  await addStaff(helper.uid, { areas: ["website"], email: helper.email });
  customer = await person();
});
beforeEach(() => (world.trouble = {}));
after(() => {
  server?.removeAllListeners("exit");
  server?.kill();
  cloud?.server.close();
  world?.server.close();
});

const act = (action, data, who = owner) => call("POST", "/api/admin/actions", { action, ...data }, { cookie: who.cookie });
const get = async (path) => (await db.doc(path).get()).data();
const ok = (result) => (assert.equal(result.status, 200, result.text), result);
const no = (result, status, code) => assert.deepEqual([result.status, result.code], [status, code]);
const cron = (secret = cronSecret) => call("GET", "/api/cron", undefined, { headers: { Authorization: `Bearer ${secret}` } });
async function until(what, name = "it to happen") {
  for (let i = 0; i < 100; i++) {
    const found = await what();
    if (found) return found;
    await new Promise((done) => setTimeout(done, 100));
  }
  assert.fail(`Waited too long for ${name}`);
}

async function enquiry(change = {}) {
  const id = randomUUID();
  const reference = newReference();
  await addEnquiry(id, { reference, customerUid: customer.uid, ...change });
  return { id, reference };
}
async function order(change = {}, about = {}) {
  const made = await enquiry({ status: "approved", quotationId: "q1", ...about });
  await addQuotation(made.id, "q1", { status: "approved" });
  await addOrder(made.id, { customerUid: customer.uid, reference: made.reference, stage: "awaiting-advance", history: [], paid: 0, whatsapp: about.consent?.whatsapp ?? false, ...change });
  return made;
}
const agreed = { consent: { privacy: true, whatsapp: true } };
const emails = (reference) => world.emails.filter((e) => e.subject.includes(reference));
const messagesOf = async (id) => (await db.collection("messages").where("about.id", "==", id).get()).docs.map((d) => ({ id: d.id, ref: d.ref, ...d.data() }));

const start = (id, amount, who = customer) => call("POST", "/api/account/payments", { order: id, amount }, { cookie: who.cookie });
const confirm = (body, who = customer) => call("POST", "/api/account/payments/confirm", body, { cookie: who.cookie });
const answerOf = (a) => ({ checkout: a.razorpay_order_id, payment: a.razorpay_payment_id, signature: a.razorpay_signature });
const razorpaySays = (event, payload, secret = razorpay.hook) => {
  const raw = JSON.stringify({ entity: "event", event, payload });
  return fetch(`${site}/api/hooks/payments`, { method: "POST", body: raw, headers: { "X-Razorpay-Signature": signed(raw, secret), "Content-Type": "application/json" } });
};
const checkoutOf = async (id, amount) => ok(await start(id, amount)).checkout ?? JSON.parse((await start(id, amount)).text).checkout;

test("paying the advance starts the order, once", async () => {
  const { id, reference } = await order();
  const checkout = await checkoutOf(id, 8000);
  assert.equal(checkout.amount, 800000);
  assert.ok(!JSON.stringify(checkout).includes(razorpay.secret));
  assert.equal((await get(`orders/${id}`)).paid, 0, "opening the window is not a payment");
  const answer = answerOf(world.customer(checkout.order));
  assert.equal(ok(await confirm(answer)).state, "received");
  assert.equal(ok(await confirm(answer)).state, "received");
  const payment = world.payments.get(answer.payment);
  for (let i = 0; i < 2; i++) assert.equal((await razorpaySays("payment.captured", { payment: { entity: payment } })).status, 200);
  const now = await get(`orders/${id}`);
  assert.deepEqual([now.paid, now.stage, now.checkout], [8000, "confirmed", undefined]);
  const saved = (await db.collection("payments").where("order", "==", id).get()).docs;
  assert.equal(saved.length, 1);
  assert.deepEqual([saved[0].id, saved[0].get("method"), saved[0].get("by"), saved[0].get("note")], [answer.payment, "online", "Razorpay", "Test payment. No real money moved."]);
  await until(() => emails(reference).some((e) => /is confirmed/.test(e.subject)) && emails(reference).some((e) => /paid online/.test(e.subject)), "emails");
  no(await act("payment.void", { payment: answer.payment, reason: "wrong" }), 409, "online-payment");
});

test("the price comes from the order, and only its customer can pay", async () => {
  const { id } = await order();
  no(await start(id, 1), 409, "changed");
  no(await start(id, 8000, await person()), 404, "not-found");
  no(await call("POST", "/api/account/payments", { order: id, amount: 8000 }), 401, "signed-out");
  assert.equal((await call("POST", "/api/account/payments", { order: id, amount: 8000 }, { cookie: customer.cookie, headers: { Origin: "https://evil.example" } })).status, 403);
  await db.doc(`orders/${id}`).update({ stage: "cancelled" });
  no(await start(id, 8000), 409, "nothing-due");
});

test("a forged or borrowed answer is refused", async () => {
  const { id } = await order();
  const { order: checkout } = await checkoutOf(id, 8000);
  const answer = answerOf(world.customer(checkout));
  no(await confirm({ ...answer, signature: "0".repeat(64) }), 400, "not-ours");
  no(await confirm(answer, await person()), 400, "not-ours");
  assert.equal((await get(`orders/${id}`)).paid, 0);
  assert.equal((await razorpaySays("payment.captured", { payment: { entity: world.payments.get(answer.payment) } }, "wrong")).status, 401);
  assert.equal((await fetch(`${site}/api/hooks/payments`, { method: "POST", body: "{}" })).status, 401);
});

test("two tabs share one payment, and a payment made elsewhere is found", async () => {
  const { id } = await order();
  const [a, b] = await Promise.all([checkoutOf(id, 8000), checkoutOf(id, 8000)]);
  assert.equal(a.order, b.order);
  world.customer(a.order);
  assert.equal(ok(await start(id, 8000)).state, "received", "pressing pay again finds the money");
  assert.equal((await get(`orders/${id}`)).paid, 8000);
});

test("a failed or closed payment changes nothing, a slow one is checked", async () => {
  const { id } = await order();
  const { order: checkout } = await checkoutOf(id, 8000);
  world.customer(checkout, "fail");
  assert.equal(ok(await confirm({ order: id })).state, "open");
  world.trouble.capture = true;
  const answer = answerOf(world.customer(checkout, "slow"));
  assert.equal(ok(await confirm(answer)).state, "checking");
  assert.equal((await get(`orders/${id}`)).paid, 0);
  assert.equal(ok(await start(id, 8000)).state, "checking", "nobody is asked to pay twice");
  world.trouble = {};
  assert.equal(ok(await confirm({ order: id })).state, "received");
  assert.equal((await get(`orders/${id}`)).stage, "confirmed");
});

test("the scheduled job finds a payment nobody told us about", async () => {
  const { id } = await order();
  const { order: checkout } = await checkoutOf(id, 8000);
  world.customer(checkout);
  await db.doc(`checkouts/${checkout}`).update({ checkAt: new Date(0) });
  assert.equal((await cron("wrong")).status, 401);
  const run = ok(await cron());
  assert.ok(run.payments >= 1);
  assert.equal((await get(`orders/${id}`)).paid, 8000);
});

test("money for a cancelled order is written down and staff are told", async () => {
  const { id, reference } = await order();
  const { order: checkout } = await checkoutOf(id, 8000);
  await db.doc(`orders/${id}`).update({ stage: "cancelled" });
  const answer = answerOf(world.customer(checkout));
  ok(await confirm(answer));
  const now = await get(`orders/${id}`);
  assert.deepEqual([now.paid, now.stage], [8000, "cancelled"]);
  const alert = await until(() => emails(reference).find((e) => /paid online/.test(e.subject)));
  assert.match(alert.text, /has to go back/);
  assert.deepEqual(alert.to, ["alerts@example.com"]);
});

test("refunds made in Razorpay appear by themselves, with paise", async () => {
  const { id } = await order();
  const answer = answerOf(world.customer((await checkoutOf(id, 8000)).order));
  const payment = world.payments.get(answer.payment);
  const refund = { id: "rfnd_test1", payment_id: payment.id, amount: 100050, currency: "INR", status: "processed", created_at: payment.created_at };
  // The refund's news overtakes the payment's
  for (let i = 0; i < 2; i++) assert.equal((await razorpaySays("refund.processed", { refund: { entity: refund }, payment: { entity: payment } })).status, 200);
  assert.equal((await get(`orders/${id}`)).paid, 6999.5);
  assert.equal((await get("payments/rfnd_test1")).kind, "refund");
  const never = { id: "pay_never", order_id: payment.order_id, amount: 5, currency: "INR", status: "refunded", captured: false, created_at: 1 };
  world.payments.set(never.id, never);
  await razorpaySays("refund.processed", { refund: { entity: { ...refund, id: "rfnd_auto", payment_id: never.id } } });
  assert.equal(await get("payments/rfnd_auto"), undefined);
});

test("if Razorpay is down nothing is claimed", async () => {
  const { id } = await order();
  world.trouble.razorpay = 500;
  no(await start(id, 8000), 502, "failed");
  assert.equal((await razorpaySays("payment.captured", { payment: { entity: { id: "pay_x" } } })).status, 500, "so that Razorpay repeats it");
  assert.equal((await get(`orders/${id}`)).paid, 0);
});

test("messages go only to people who agreed, by the way they chose", async () => {
  const quiet = await enquiry();
  const open = await enquiry(agreed);
  const quote = (id) => ({ enquiry: id, replaces: null, items: [{ label: "Silk", amount: "9500" }], advance: "0", expectedBy: inDays(30), validUntil: inDays(10), message: "" });
  ok(await act("quotation.send", quote(quiet.id)));
  ok(await act("quotation.send", quote(open.id)));
  const mail = await until(() => emails(open.reference)[0]);
  assert.deepEqual(mail.to, [customer.email]);
  assert.ok(!mail.text.includes("9,500") && !mail.html.includes("9,500"), "no price in a message");
  assert.match(mail.html, new RegExp(`/account/enquiries/${open.id}`));
  const chat = await until(() => world.whatsapps.find((m) => JSON.stringify(m).includes(open.reference)));
  assert.deepEqual([chat.to, chat.type, chat.template.name, chat.template.components[0].parameters.length], ["+919876543210", "template", "afsaira_quotation_ready", 3]);
  await until(() => emails(quiet.reference)[0]);
  assert.ok(!world.whatsapps.some((m) => JSON.stringify(m).includes(quiet.reference)));
  const event = await until(() => world.events.find((e) => e.reference === open.reference));
  assert.equal(event.event, "quotation-ready");
  assert.ok(!/Asha|9876543210|@/.test(JSON.stringify(event)), "n8n gets no personal details");
});

test("a new enquiry is answered and staff are told, with WhatsApp only when ticked", async () => {
  const answers = {
    name: "Meera Sample", phone: "9822222222", email: "", garment: "kurti", garmentOther: "", wearer: "woman", fabric: "own", fabricNote: "", occasion: "festive", occasionOther: "",
    method: "online", appointmentDate: "", appointmentTime: "", unit: "in", measurements: { bust: "36", waist: "30", hip: "38", shoulder: "14", sleeve: "17", topLength: "42" }, measureNote: "",
    fit: "regular", notes: "Round neck", region: "delhi-ncr", city: "Delhi", pincode: "110001", date: inDays(30), budget: "", guardian: false, consent: true, understood: true,
  };
  const sent = async (change) => {
    const body = new FormData();
    const id = randomUUID();
    body.set("id", id);
    body.set("answers", JSON.stringify({ ...answers, ...change }));
    const result = await call("POST", "/api/enquiries", body);
    assert.equal(result.status, 201, result.text);
    return { id, reference: result.reference };
  };
  const [plain, ticked] = [await sent({}), await sent({ updates: true, email: "meera@example.com" })];
  await until(() => emails(ticked.reference).length === 2 && emails(plain.reference).length === 1, "emails");
  assert.deepEqual(emails(plain.reference)[0].to, ["alerts@example.com"]);
  const mail = emails(ticked.reference).find((e) => e.to[0] === "meera@example.com");
  assert.match(mail.text, /enquiry, not an order/);
  assert.match(mail.text, /\/track-order/);
  const chats = () => world.whatsapps.filter((m) => m.to === "+919822222222");
  await until(() => chats().length);
  assert.equal(chats().length, 1);
  assert.equal(chats()[0].template.name, "afsaira_enquiry_received");
});

test("a change that is refused sends nothing", async () => {
  const { id } = await order({ stage: "ready", paid: 21000 });
  no(await act("order.stage", { order: id, from: "cutting", to: "stitching" }), 409, "changed");
  assert.equal((await messagesOf(id)).length, 0);
});

test("a failed email is tried again without arriving twice", async () => {
  const { id, reference } = await order({ stage: "finishing", paid: 21000 });
  world.trouble.email = "cut";
  ok(await act("order.stage", { order: id, from: "finishing", to: "ready" }));
  const waiting = await until(async () => (await messagesOf(id)).find((m) => m.channel === "email" && m.problem));
  assert.equal(waiting.status, "waiting");
  world.trouble = {};
  await waiting.ref.update({ nextAt: new Date(0) });
  ok(await cron());
  assert.equal((await waiting.ref.get()).get("status"), "sent");
  assert.equal(emails(reference).length, 1);
});

test("a WhatsApp message that may have arrived is not repeated by itself", async () => {
  const { id, reference } = await order({ stage: "finishing", paid: 21000 }, agreed);
  world.trouble.message = "cut";
  ok(await act("order.stage", { order: id, from: "finishing", to: "ready" }));
  const failed = await until(async () => (await messagesOf(id)).find((m) => m.channel === "whatsapp" && m.status === "failed"));
  assert.match(failed.problem, /may or may not/);
  const page = await call("GET", "/admin/messages?show=failed", undefined, { cookie: owner.cookie });
  assert.match(page.text, /may or may not/);
  world.trouble = {};
  ok(await cron());
  const count = () => world.whatsapps.filter((m) => JSON.stringify(m).includes(reference)).length;
  assert.equal(count(), 1);
  no(await act("message.retry", { message: failed.id }, helper), 403, "not-allowed");
  ok(await act("message.retry", { message: failed.id }));
  assert.equal((await failed.ref.get()).get("status"), "sent");
  assert.equal(count(), 2);
});

test("a refusal stops at once, and very late news is not sent", async () => {
  const one = await order({ stage: "finishing", paid: 21000 });
  world.trouble.resend = 422;
  ok(await act("order.stage", { order: one.id, from: "finishing", to: "ready" }));
  const failed = await until(async () => (await messagesOf(one.id)).find((m) => m.channel === "email" && m.status === "failed"));
  assert.equal(failed.tries, 1);
  world.trouble = {};
  await failed.ref.update({ status: "waiting", nextAt: new Date(0), since: new Date(Date.now() - 72 * 36e5) });
  ok(await cron());
  assert.match((await failed.ref.get()).get("problem"), /too long/);
  ok(await act("message.drop", { message: failed.id }));
  assert.equal((await failed.ref.get()).exists, false);
});

test("customers switch WhatsApp off in their account or by replying STOP", async () => {
  const { id } = await order({}, { ...agreed, phone: "+919811111111" });
  const choose = (on, who = customer) => call("POST", "/api/account/whatsapp", { enquiry: id, on }, { cookie: who.cookie });
  assert.equal((await choose(false, await person())).status, 404);
  ok(await choose(false));
  assert.deepEqual([(await get(`enquiries/${id}`)).consent.whatsapp, (await get(`orders/${id}`)).whatsapp], [false, false]);
  ok(await choose(true));

  const say = (value, secret = whatsapp.appSecret) => {
    const raw = JSON.stringify({ object: "whatsapp_business_account", entry: [{ changes: [{ field: "messages", value: { metadata: { phone_number_id: whatsapp.phoneId }, ...value } }] }] });
    return fetch(`${site}/api/hooks/whatsapp`, { method: "POST", body: raw, headers: { "X-Hub-Signature-256": `sha256=${signed(raw, secret)}` } });
  };
  const text = (body, wamid = randomUUID()) => ({ messages: [{ id: wamid, from: "919811111111", type: "text", text: { body } }] });
  assert.equal((await say(text("STOP"), "wrong")).status, 401);
  assert.equal((await get(`enquiries/${id}`)).consent.whatsapp, true);
  const question = text("Can I collect it?");
  for (let i = 0; i < 2; i++) assert.equal((await say(question)).status, 200);
  await until(() => world.emails.find((e) => e.text.includes("Can I collect it?")));
  assert.equal((await messagesOf(id)).filter((m) => m.event === "staff-reply" && m.channel === "email").length, 1);
  assert.equal((await say(text("Stop please"))).status, 200);
  assert.deepEqual([(await get(`enquiries/${id}`)).consent.whatsapp, (await get(`orders/${id}`)).whatsapp], [false, false]);

  const hello = (token) => fetch(`${site}/api/hooks/whatsapp?hub.mode=subscribe&hub.verify_token=${token}&hub.challenge=4711`);
  assert.equal(await (await hello(whatsapp.verify)).text(), "4711");
  assert.equal((await hello("wrong")).status, 403);
});

test("news that a WhatsApp message failed reaches staff", async () => {
  const { id } = await order({ stage: "finishing", paid: 21000 }, agreed);
  ok(await act("order.stage", { order: id, from: "finishing", to: "ready" }));
  const sent = await until(async () => (await messagesOf(id)).find((m) => m.channel === "whatsapp" && m.status === "sent"));
  const raw = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: whatsapp.phoneId }, statuses: [{ id: sent.sentId, status: "failed", errors: [{ title: "Not on WhatsApp" }] }] } }] }] });
  await fetch(`${site}/api/hooks/whatsapp`, { method: "POST", body: raw, headers: { "X-Hub-Signature-256": `sha256=${signed(raw, whatsapp.appSecret)}` } });
  assert.match((await sent.ref.get()).get("problem"), /Not on WhatsApp/);
});

const box = { weight: "1.2", length: "30", breadth: "25", height: "8", ewaybill: "" };
const parcelOf = async (id) => (await get(`orders/${id}`)).parcel;
const courierSays = (awb, status, date, key = parcelKey) =>
  fetch(`${site}/api/hooks/parcels`, { method: "POST", body: JSON.stringify({ awb, shipment_status_id: status, current_status_id: 7, scans: [{ date }] }), headers: { "x-api-key": key, "Content-Type": "application/json" } });
const packed = () => order({ stage: "ready", paid: 21000 });

test("a courier is compared, booked once, and moves the order by itself", async () => {
  const { id, reference } = await packed();
  no(await act("parcel.quote", { order: id, ...box }, helper), 403, "not-allowed");
  assert.equal((await act("parcel.quote", { order: id, ...box, weight: "0" })).status, 422);
  ok(await act("parcel.quote", { order: id, ...box }));
  const { options } = await parcelOf(id);
  assert.deepEqual(options.map((o) => [o.id, o.rate]), [[10, 92.5], [24, 148]]);
  no(await act("parcel.book", { order: id, courier: 10, rate: 50 }), 409, "old-price");
  const before = world.wallet;
  const results = await Promise.all([1, 2, 3].map(() => act("parcel.book", { order: id, courier: 10, rate: 92.5 })));
  assert.ok(results.some((r) => r.status === 200) && results.every((r) => r.status === 200 || r.code === "busy"), results.map((r) => r.text).join());
  assert.equal(before - world.wallet, 92.5);
  const { awb, state, pickup } = await parcelOf(id);
  assert.deepEqual([state, pickup], ["booked", "2027-01-02"]);
  assert.equal((await get(`orders/${id}`)).stage, "ready", "booked is not sent");
  no(await act("order.cancel", { order: id, reason: "changed mind" }), 409, "parcel-first");
  no(await act("order.stage", { order: id, from: "ready", to: "finishing" }), 409, "parcel-first");
  no(await act("order.dispatch", { order: id, method: "hand", courier: "", tracking: "" }), 409, "parcel-first");
  const label = await call("GET", `/api/admin/labels/${id}`, undefined, { cookie: owner.cookie });
  assert.deepEqual([label.status, /label/.test(label.headers.get("location"))], [303, true]);
  assert.equal((await call("GET", `/api/admin/labels/${id}`, undefined, { cookie: customer.cookie })).status, 404);

  assert.equal((await courierSays(awb, 42, "2027-01-02 10:00:00", "wrong")).status, 401);
  assert.equal((await courierSays("123456", 7, "2027-01-01 00:00:00")).status, 200);
  await courierSays(awb, 18, "2027-01-02 12:00:00");
  let now = await get(`orders/${id}`);
  assert.deepEqual([now.stage, now.delivery.tracking], ["dispatched", awb]);
  await courierSays(awb, 42, "2027-01-02 10:00:00");
  assert.equal((await parcelOf(id)).status, 18, "older news is ignored");
  assert.match((await call("GET", `/account/enquiries/${id}`, undefined, { cookie: customer.cookie })).text, new RegExp(`shiprocket.co/tracking/${awb}`));
  await courierSays(awb, 7, "2027-01-04 12:00:00");
  await courierSays(awb, 18, "2027-01-04 13:00:00");
  now = await get(`orders/${id}`);
  assert.deepEqual([now.stage, now.parcel.status, now.parcel.checkAt], ["delivered", 7, undefined]);
  await until(() => emails(reference).some((e) => /on its way/.test(e.subject)) && emails(reference).some((e) => /has arrived/.test(e.subject)));
});

test("a booking cut off half-way is found again, not paid twice", async () => {
  const { id } = await packed();
  ok(await act("parcel.quote", { order: id, ...box }));
  const before = world.wallet;
  world.trouble.assign = "cut";
  no(await act("parcel.book", { order: id, courier: 10, rate: 92.5 }), 409, "courier");
  assert.equal((await parcelOf(id)).state, "stuck");
  no(await act("order.dispatch", { order: id, method: "hand", courier: "", tracking: "" }), 409, "parcel-first");
  world.trouble = {};
  ok(await act("parcel.book", { order: id, courier: 10, rate: 92.5 }));
  assert.equal((await parcelOf(id)).state, "booked");
  assert.equal(before - world.wallet, 92.5);
});

test("an empty wallet, a far address and a refused pickup are explained", async () => {
  const { id } = await packed();
  ok(await act("parcel.quote", { order: id, ...box }));
  const wallet = world.wallet;
  world.wallet = 0;
  no(await act("parcel.book", { order: id, courier: 10, rate: 92.5 }), 409, "courier");
  assert.match((await parcelOf(id)).problem, /recharge/);
  world.wallet = wallet;
  world.trouble.pickup = true;
  no(await act("parcel.book", { order: id, courier: 10, rate: 92.5 }), 409, "courier");
  assert.deepEqual([(await parcelOf(id)).state, (await parcelOf(id)).pickup], ["booked", null]);
  world.trouble = {};
  ok(await act("parcel.pickup", { order: id }));

  const far = await packed();
  await db.doc(`orders/${far.id}`).update({ "address.pincode": "999999" });
  no(await act("parcel.quote", { order: far.id, ...box }), 409, "courier");
  assert.match((await parcelOf(far.id)).problem, /No Courier/);
  ok(await act("order.dispatch", { order: far.id, method: "hand", courier: "", tracking: "" }));
});

test("a cancelled courier can be booked again as a new parcel", async () => {
  const { id, reference } = await packed();
  ok(await act("parcel.quote", { order: id, ...box }));
  ok(await act("parcel.book", { order: id, courier: 10, rate: 92.5 }));
  const first = (await parcelOf(id)).awb;
  ok(await act("parcel.cancel", { order: id }));
  no(await act("parcel.book", { order: id, courier: 10, rate: 92.5 }), 409, "changed");
  ok(await act("parcel.quote", { order: id, ...box, weight: "2" }));
  ok(await act("parcel.book", { order: id, courier: 24, rate: 148 }));
  assert.notEqual((await parcelOf(id)).awb, first);
  assert.deepEqual([...world.parcels.values()].filter((p) => p.order.order_id.startsWith(reference)).map((p) => p.order.order_id), [`${reference}-1`, `${reference}-2`]);
});

test("parcels are also followed without the courier's news, and trouble alerts staff", async () => {
  const { id, reference } = await packed();
  await db.doc(`orders/${id}`).update({ total: 60000, paid: 60000 });
  no(await act("parcel.quote", { order: id, ...box }), 409, "needs-ewaybill");
  ok(await act("parcel.quote", { order: id, ...box, ewaybill: "123456789012" }));
  ok(await act("parcel.book", { order: id, courier: 10, rate: 92.5 }));
  const { awb } = await parcelOf(id);
  assert.equal(world.byAwb.get(awb).order.ewaybill_no, "123456789012");
  Object.assign(world.byAwb.get(awb), { status: 21, scans: [{ date: "2027-01-03 10:00:00" }] });
  await db.doc(`orders/${id}`).update({ "parcel.checkAt": new Date(0) });
  assert.ok(ok(await cron()).parcels >= 1);
  assert.equal((await get(`orders/${id}`)).stage, "dispatched");
  const alert = await until(() => emails(reference).find((e) => /problem with the parcel/.test(e.subject)));
  assert.match(alert.text, /could not be delivered/);
});

test("the set-up page shows what is on, and no secret", async () => {
  const setup = await call("GET", "/admin/setup", undefined, { cookie: owner.cookie });
  assert.equal(setup.status, 200);
  assert.match(setup.text, /Test mode/);
  for (const secret of [razorpay.secret, razorpay.hook, razorpay.key, whatsapp.token, whatsapp.appSecret, parcelKey, cronSecret, "standin-email", "standin-password"]) assert.ok(!setup.text.includes(secret), secret);
  assert.equal((await call("GET", "/admin/setup", undefined, { cookie: helper.cookie })).status, 404);
  assert.equal((await call("GET", "/admin/messages", undefined, { cookie: helper.cookie })).status, 404);
});

test("pages say which other websites they may use", async () => {
  const policy = (await call("GET", "/")).headers.get("content-security-policy");
  assert.match(policy, /default-src 'self'/);
  assert.match(policy, /frame-src https:\/\/\*\.razorpay\.com/);
  assert.match(policy, /frame-ancestors 'none'/);
});
