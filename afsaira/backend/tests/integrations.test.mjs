// Online payments, messages and couriers, against the built website with local
// emulators and stand-ins for every outside service. Run with: npm test
import { bookingBody, formAnswers } from "./support/answers.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { newReference, visit } from "./support/client.mjs";
import { cloudinaryUrl, startCloudinary } from "./support/cloudinary.mjs";
import { addEnquiry, addOrder, addProduct, addQuotation, addStaff, db, inDays, openForBusiness, passes } from "./support/sample.mjs";
import { cronSecret, parcelKey, razorpay, serviceEnv, signed, startServices, whatsapp } from "./support/services.mjs";
import { apiOf, startSite } from "./support/site.mjs";

const PORT = 3167;
const site = `http://localhost:${PORT}`;
const { call, person } = visit(site);
let world, cloud, server, owner, helper, customer;

before(async () => {
  await openForBusiness();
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
  server?.stop();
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

const start = (id, amount, who = customer) => call("POST", "/api/payments", { order: id, amount }, { cookie: who.cookie });
const confirm = (body, who = customer) => call("POST", "/api/payments/confirm", body, { cookie: who.cookie });
const answerOf = (a) => ({ checkout: a.razorpay_order_id, payment: a.razorpay_payment_id, signature: a.razorpay_signature });
const razorpaySays = (event, payload, secret = razorpay.hook, number = randomUUID().replaceAll("-", "")) => {
  const raw = JSON.stringify({ entity: "event", event, payload });
  return fetch(`${apiOf(site)}/api/hooks/payments`, { method: "POST", body: raw, headers: { "X-Razorpay-Signature": signed(raw, secret), "X-Razorpay-Event-Id": number, "Content-Type": "application/json" } });
};
const checkoutOf = async (id, amount, who) => ok(await start(id, amount, who)).checkout;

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
  no(await call("POST", "/api/payments", { order: id, amount: 8000 }), 401, "signed-out");
  assert.equal((await call("POST", "/api/payments", { order: id, amount: 8000 }, { cookie: customer.cookie, headers: { Origin: "https://evil.example" } })).status, 403);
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
  assert.equal((await fetch(`${apiOf(site)}/api/hooks/payments`, { method: "POST", body: "{}" })).status, 401);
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
  const { id, reference } = await order();
  const answer = answerOf(world.customer((await checkoutOf(id, 8000)).order));
  const refund = world.refund(answer.payment, 100050);
  // The refund's news overtakes the payment's
  for (const event of ["refund.processed", "refund.created", "refund.processed"]) assert.equal((await razorpaySays(event, { refund: { entity: refund } })).status, 200);
  assert.equal((await get(`orders/${id}`)).paid, 6999.5);
  const saved = await get(`payments/${refund.id}`);
  assert.deepEqual([saved.kind, saved.refundOf, saved.receipt], ["refund", answer.payment, `${reference}-2`]);
  assert.equal((await messagesOf(id)).filter((m) => m.event === "refund-made" && m.channel === "email").length, 1);
  const never = { id: "pay_never", order_id: world.payments.get(answer.payment).order_id, amount: 5, currency: "INR", status: "refunded", captured: false, created_at: 1 };
  world.payments.set(never.id, never);
  const auto = world.refund(never.id, 5);
  await razorpaySays("refund.processed", { refund: { entity: auto } });
  assert.equal(await get(`payments/${auto.id}`), undefined);
});

const seen = async (path, who = customer) => (await call("GET", path, undefined, { cookie: who.cookie })).text.replace(/<!-- -->/g, "");
async function paidOrder(change, about) {
  const made = await order(change, about);
  const answer = answerOf(world.customer((await checkoutOf(made.id, 8000)).order));
  ok(await confirm(answer));
  return { ...made, payment: answer.payment };
}

test("a refund counts only once it is processed, and a failed one alerts staff", async () => {
  const { id, reference, payment } = await paidOrder();
  const [slow, bad] = [world.refund(payment, 200000, "pending"), world.refund(payment, 100000, "failed")];
  for (const refund of [slow, bad]) await razorpaySays("refund.created", { refund: { entity: refund } });
  assert.equal((await get(`orders/${id}`)).paid, 8000, "a refund on its way has not left yet");
  const page = await seen(`/account/enquiries/${id}`);
  assert.match(page, /₹2,000 is on its way back/);
  assert.match(page, /₹1,000 did not go through/);
  await until(() => emails(reference).some((e) => /refund did not go through/.test(e.subject)));
  assert.ok(!emails(reference).some((e) => /have refunded/.test(e.subject)));

  // Nobody tells us that it arrived, so the scheduled job asks
  slow.status = "processed";
  await db.doc(`payments/${payment}`).update({ refundCheckAt: new Date(0) });
  assert.ok(ok(await cron()).refunds >= 1);
  assert.equal((await get(`orders/${id}`)).paid, 6000);
  assert.deepEqual([(await get(`payments/${payment}`)).refunds[slow.id].state, (await get(`payments/${payment}`)).refundCheckAt], ["processed", undefined]);

  // A refund that no webhook told us about, looked up by staff
  world.refund(payment, 50000);
  no(await act("payment.check", { payment }, helper), 403, "not-allowed");
  for (let i = 0; i < 2; i++) ok(await act("payment.check", { payment }));
  assert.equal((await get(`orders/${id}`)).paid, 5500);
  assert.ok((await seen(`/admin/orders/${id}`, owner)).includes("did not go through"));
});

test("the same webhook event is dealt with once, and a failed one comes again", async () => {
  const { id } = await order();
  const payment = world.payments.get(answerOf(world.customer((await checkoutOf(id, 8000)).order)).payment);
  const number = `evt${randomUUID().slice(0, 8)}`;
  const news = (entity) => razorpaySays("payment.captured", { payment: { entity } }, razorpay.hook, number);
  world.trouble.razorpay = 500;
  assert.equal((await news(payment)).status, 502);
  world.trouble = {};
  assert.deepEqual(await (await news(payment)).json(), { ok: true });
  assert.deepEqual(await (await news(payment)).json(), { ok: true, repeated: true });
  assert.equal((await get(`orders/${id}`)).paid, 8000);
  // The number is not signed: another message that borrows it is not mistaken for this one
  const other = await order();
  const second = world.payments.get(answerOf(world.customer((await checkoutOf(other.id, 8000)).order)).payment);
  assert.deepEqual(await (await news(second)).json(), { ok: true });
  assert.equal((await get(`orders/${other.id}`)).paid, 8000);
  const kept = await get(`webhookEvents/${number}`);
  assert.deepEqual(Object.keys(kept).sort(), ["at", "body", "event", "expiresAt"]);
  assert.equal((await razorpaySays("subscription.charged", {})).status, 200, "other news is ignored");
});

test("each payment has a numbered receipt for its customer and for staff with money access", async () => {
  const { id, reference, payment } = await paidOrder();
  const saved = await get(`payments/${payment}`);
  assert.deepEqual([saved.receipt, saved.part, saved.way, saved.test], [`${reference}-1`, "advance", "card", true]);
  assert.ok(!/4242|Card Holder|Visa|x@example|9000000000/.test(JSON.stringify(saved)), "no card details");
  const path = `/account/enquiries/${id}/receipts/${payment}`;
  const receipt = await seen(path);
  for (const part of [`${reference}-1`, "₹8,000", payment, "Online, Card", "Test only", "not a tax invoice"]) assert.ok(receipt.includes(part), part);
  assert.ok((await seen(`/account/enquiries/${id}`)).includes(path));
  for (const who of [await person(), helper]) assert.equal((await call("GET", path, undefined, { cookie: who.cookie })).status, 404);
  const other = await order();
  assert.equal((await call("GET", `/account/enquiries/${other.id}/receipts/${payment}`, undefined, { cookie: customer.cookie })).status, 404, "a payment of another order");
  const theirs = `/admin/orders/${id}/receipts/${payment}`;
  assert.ok((await seen(theirs, owner)).includes(`${reference}-1`));
  for (const who of [customer, helper]) assert.equal((await call("GET", theirs, undefined, { cookie: who.cookie })).status, 307);

  // One written down by hand, then crossed out
  const cash = randomUUID();
  ok(await act("payment.add", { id: cash, order: id, kind: "received", amount: "500", method: "cash", paidOn: inDays(0), note: "STAFF-NOTE" }));
  assert.deepEqual([(await get(`payments/${cash}`)).receipt, (await get(`payments/${cash}`)).part], [`${reference}-2`, "balance"]);
  const mine = await seen(`/account/enquiries/${id}/receipts/${cash}`);
  assert.ok(mine.includes("Cash") && !mine.includes("STAFF-NOTE") && !mine.includes("Test only"));
  ok(await act("payment.void", { payment: cash, reason: "Wrong order" }));
  assert.equal((await call("GET", `/account/enquiries/${id}/receipts/${cash}`, undefined, { cookie: customer.cookie })).status, 404);
  assert.match(await seen(`/admin/orders/${id}/receipts/${cash}`, owner), /Crossed out/);
});

test("the page says that the bank is still busy until Razorpay knows more", async () => {
  const { id } = await order();
  const { order: checkout } = await checkoutOf(id, 8000);
  world.trouble.capture = true;
  const payment = world.payments.get(answerOf(world.customer(checkout, "slow")).payment);
  await razorpaySays("payment.authorized", { payment: { entity: payment } });
  assert.match(await seen(`/account/enquiries/${id}`), /bank is still working on it/);
  payment.status = "failed";
  await razorpaySays("payment.failed", { payment: { entity: payment } });
  const page = await seen(`/account/enquiries/${id}`);
  assert.ok(!/bank is still working on it/.test(page) && /Pay the advance/.test(page));
  assert.equal((await get(`orders/${id}`)).paid, 0);
});

test("each step has its own message, sent once", async () => {
  const { id, reference } = await enquiry({ status: "quoted", quotationId: "q1", ...agreed });
  await addQuotation(id, "q1");
  const told = async () => [...new Set((await messagesOf(id)).filter((m) => !m.event.startsWith("staff-")).map((m) => m.event))].sort();
  const now = async (...events) => assert.deepEqual(await told(), events.sort());
  const address = { name: "Asha Sample", phone: "9876543210", line1: "12 Sample Street", line2: "", city: "Delhi", state: "Delhi", pincode: "110001" };
  ok(await call("POST", "/api/account/quotation", { answer: "approve", enquiry: id, quotation: "q1", total: 21000, address, agreed: true }, { cookie: customer.cookie }));
  await now("quotation-approved");
  ok(await confirm(answerOf(world.customer((await checkoutOf(id, 8000)).order))));
  await now("quotation-approved", "advance-received");
  const move = (from, to) => act("order.stage", { order: id, from, to });
  for (const [from, to] of [["confirmed", "cutting"], ["cutting", "confirmed"], ["confirmed", "cutting"], ["cutting", "stitching"], ["stitching", "finishing"], ["finishing", "quality-check"]]) ok(await move(from, to));
  await now("quotation-approved", "advance-received", "production-started");
  ok(await act("order.quality", passes(id)));
  await now("quotation-approved", "advance-received", "production-started", "balance-needed");
  ok(await confirm(answerOf(world.customer((await checkoutOf(id, 13000)).order))));
  await now("quotation-approved", "advance-received", "production-started", "balance-needed", "payment-received", "order-ready");
  ok(await act("order.dispatch", { order: id, method: "courier", courier: "Test Courier", tracking: "T1" }));
  ok(await move("dispatched", "delivered"));
  const all = await messagesOf(id);
  await now("quotation-approved", "advance-received", "production-started", "balance-needed", "payment-received", "order-ready", "order-sent", "order-delivered");
  assert.equal(all.filter((m) => m.channel === "email" && !m.event.startsWith("staff-")).length, 8, "each once");
  // A template cannot say "test", so a test payment sends no WhatsApp message
  assert.deepEqual(all.filter((m) => m.channel === "whatsapp").map((m) => m.event).sort(), ["balance-needed", "order-delivered", "order-ready", "order-sent", "production-started", "quotation-approved"]);
  const mail = await until(() => emails(reference).find((e) => /have your advance/.test(e.subject)));
  assert.match(mail.subject, /^\[Test\]/);
  assert.match(mail.text, /No real money moved/);
  const balance = await until(() => emails(reference).find((e) => /is left to pay/.test(e.subject)));
  assert.ok(balance.text.includes("₹13,000") && !/^\[Test\]/.test(balance.subject));
});

test("if Razorpay is down nothing is claimed", async () => {
  const { id } = await order();
  world.trouble.razorpay = 500;
  no(await start(id, 8000), 502, "failed");
  assert.equal((await razorpaySays("payment.captured", { payment: { entity: { id: "pay_x" } } })).status, 502, "so that Razorpay repeats it");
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

test("a booking is acknowledged and staff are told, with WhatsApp only when ticked", async () => {
  const sent = async (change) => {
    const body = bookingBody({ ...formAnswers, name: "Meera Sample", phone: "9822222222", ...change });
    const result = await call("POST", "/api/stitching/bookings", body);
    assert.equal(result.status, 201, result.text);
    return { id: body.id, reference: result.reference };
  };
  const [plain, ticked] = [await sent({ email: "quiet@example.com" }), await sent({ updates: true, email: "meera@example.com" })];
  await until(() => emails(ticked.reference).length === 2 && emails(plain.reference).length === 2, "emails");
  assert.deepEqual(emails(plain.reference).map((e) => e.to[0]).sort(), ["alerts@example.com", "quiet@example.com"]);
  const mail = emails(ticked.reference).find((e) => e.to[0] === "meera@example.com");
  assert.match(mail.text, /not a confirmed appointment/);
  assert.match(mail.text, /\/track-order/);
  const alert = emails(ticked.reference).find((e) => e.to[0] === "alerts@example.com");
  assert.ok(!/Meera|9822222222/.test(alert.text), "alerts leave the customer's name and number out");
  const chats = () => world.whatsapps.filter((m) => m.to === "+919822222222");
  await until(() => chats().length);
  assert.equal(chats().length, 1);
  assert.equal(chats()[0].template.name, "afsaira_booking_received");

  // Each step of the appointment has its own message, and the customer's own step tells staff
  const events = async (id) => (await messagesOf(id)).filter((m) => m.channel === "email").map((m) => m.event).sort();
  const [slot, other] = [{ date: inDays(11), time: "09:00" }, { date: inDays(12), time: "10:00" }];
  ok(await act("appointment.confirm", { appointment: ticked.id, ...slot }));
  ok(await act("appointment.propose", { appointment: ticked.id, ...other, note: "" }));
  ok(await call("POST", "/api/stitching/bookings/answer", { who: { reference: ticked.reference, phone: "9822222222" }, answer: { appointment: ticked.id, answer: "accept" } }));
  ok(await act("appointment.finish", { appointment: ticked.id, to: "cancelled" }));
  assert.deepEqual(await events(ticked.id), ["booking-received", "staff-visit", "staff-visit-answer", "visit-cancelled", "visit-confirmed", "visit-moved", "visit-proposed"]);
});

test("a question and a new account reach staff, without personal details", async () => {
  const id = randomUUID();
  assert.equal((await call("POST", "/api/contact", { id, name: "Curious Person", phone: "", email: "curious@example.com", text: "Do you stitch blouses?", consent: true, company: "" })).status, 201);
  const [message] = await until(async () => { const found = await messagesOf(id); return found.length && found[0].status === "sent" && found; });
  assert.equal(message.event, "staff-enquiry");
  assert.ok(!world.emails.some((e) => /curious@example\.com|Curious Person/.test(JSON.stringify(e))));
});

/** Each account can order only so often, so every test shops with one of its own. A bag of one kind of piece, as the checkout page sends it. */
const home = { name: "Asha Sample", phone: "9876543210", line1: "12 Sample Street", line2: "", city: "Delhi", state: "Delhi", pincode: "110001" };
const bag = (product, seen, change = {}) => ({ id: randomUUID(), lines: [{ product, size: "S", colour: null, quantity: 1 }], seen, payBy: "online", address: home, note: "", updates: true, agreed: true, ...change });
const buy = (body, who) => call("POST", "/api/orders", body, { cookie: who?.cookie });
const left = async (product, size = "S") => (await get(`products/${product}`)).stock[`${size}|`];
async function piece(change = {}) {
  const id = randomUUID();
  await addProduct(id, change);
  return id;
}

test("a piece is bought, paid through Razorpay, packed, sent and delivered", async () => {
  const shopper = await person();
  const product = await piece({ name: "Rose Kurti" });
  const body = bag(product, 4100, { lines: [{ product, size: "S", colour: null, quantity: 2 }] });
  for (const result of await Promise.all([buy(body, shopper), buy(body, shopper)])) assert.equal(result.status, 201, result.text);
  let saved = await get(`orders/${body.id}`);
  assert.deepEqual([saved.kind, saved.stage, saved.total, saved.deliveryFee, saved.paid, saved.advance], ["shop", "awaiting-advance", 4100, 100, 0, 4100]);
  assert.equal(await left(product), 1, "taken off the shelf once");
  const seen = async (path) => (await call("GET", path, undefined, { cookie: shopper.cookie })).text;
  assert.match(await seen(`/account/orders/${body.id}`), /Rose Kurti/);
  no(await start(body.id, 100, shopper), 409, "changed");
  ok(await confirm(answerOf(world.customer((await checkoutOf(body.id, 4100, shopper)).order)), shopper));
  saved = await get(`orders/${body.id}`);
  assert.deepEqual([saved.stage, saved.paid, saved.holdUntil], ["confirmed", 4100, undefined]);
  assert.ok(emailsOf(await messagesOf(body.id)).includes("shop-confirmed") && emailsOf(await messagesOf(body.id)).includes("staff-order"));

  assert.match((await call("GET", `/admin/orders/${body.id}`, undefined, { cookie: owner.cookie })).text, /What to pack/);
  no(await act("order.stage", { order: body.id, from: "confirmed", to: "cutting" }), 409, "changed");
  ok(await act("order.stage", { order: body.id, from: "confirmed", to: "ready" }));
  ok(await act("order.dispatch", { order: body.id, method: "courier", courier: "Test Courier", tracking: "T9" }));
  ok(await act("order.stage", { order: body.id, from: "dispatched", to: "delivered" }));
  const events = emailsOf(await messagesOf(body.id));
  for (const event of ["order-sent", "order-delivered"]) assert.ok(events.includes(event), event);
  assert.match((await call("POST", "/api/track", { reference: saved.reference, phone: "9876543210" })).text, /Delivered/);
  assert.equal((await call("GET", `/account/orders/${body.id}`, undefined, { cookie: (await person()).cookie })).text.includes("Rose Kurti"), false);
});
const emailsOf = (messages) => messages.filter((m) => m.channel === "email").map((m) => m.event);

test("the server sets the price, checks the stock and the place, and trusts nothing from the page", async () => {
  const shopper = await person();
  const product = await piece({ price: 3000, salePrice: 2500 });
  const hidden = await piece({ published: false });
  const priceless = await piece({ price: null });
  no(await buy(bag(product, 2600), null), 401, "signed-out");
  for (const [body, code] of [
    [bag(product, 1), "changed"], [bag(product, 3100), "changed"], [bag(hidden, 2100), "changed"], [bag(priceless, 100), "changed"], [bag(randomUUID(), 2100), "changed"],
    [bag(product, 10100, { lines: [{ product, size: "S", colour: null, quantity: 4 }] }), "sold-out"], [bag(product, 2600, { lines: [{ product, size: "XL", colour: null, quantity: 1 }] }), "changed"],
    [bag(product, 2600, { address: { ...home, pincode: "400001" } }), "no-delivery"],
  ]) no(await buy(body, shopper), 409, code);
  for (const change of [{ agreed: false }, { payBy: "later" }, { price: 1 }, { lines: [] }, { lines: [{ product, size: "S", colour: null, quantity: -1 }] }]) assert.equal((await buy(bag(product, 2600, change), shopper)).status, 422, JSON.stringify(change));
  assert.equal(await left(product), 3);
});

test("the last piece is sold once", async () => {
  const product = await piece({ stock: { "S|": 1, "M|": 0 } });
  const people = await Promise.all([1, 2, 3].map(() => person()));
  const results = await Promise.all(people.map((who) => buy(bag(product, 2100), who)));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
  assert.equal(await left(product), 0);
});

test("unpaid pieces go back on sale, unless the money is on its way", async () => {
  const shopper = await person();
  const product = await piece();
  const [mine, late, paid] = [bag(product, 2100), bag(product, 2100), bag(product, 2100)];
  for (const body of [mine, late, paid]) assert.equal((await buy(body, shopper)).status, 201);
  assert.equal(await left(product), 0);
  const drop = (order, who = shopper) => call("DELETE", `/api/orders/${order}`, undefined, { cookie: who.cookie });
  no(await drop(mine.id, await person()), 404, "not-found");
  ok(await drop(mine.id));
  ok(await drop(mine.id));
  assert.equal(await left(product), 1);
  // Paid in Razorpay, but the page was closed before it could say so
  world.customer((await checkoutOf(paid.id, 2100, shopper)).order);
  for (const { id } of [late, paid]) await db.doc(`orders/${id}`).update({ holdUntil: new Date(0) });
  ok(await cron());
  assert.deepEqual([(await get(`orders/${late.id}`)).stage, (await get(`orders/${paid.id}`)).stage, await left(product)], ["cancelled", "confirmed", 2]);
  no(await drop(paid.id), 409, "changed");
  no(await start(late.id, 2100, shopper), 409, "nothing-due");
  // Staff cancel a paid order: the pieces come back once
  ok(await act("order.cancel", { order: paid.id, reason: "Damaged in the store" }));
  assert.equal(await left(product), 3);
  no(await act("order.stage", { order: paid.id, from: "cancelled", to: "confirmed" }), 409, "changed");
});

test("cash on delivery is confirmed at once, limited, and stays unpaid until the money is there", async () => {
  const shopper = await person();
  const product = await piece({ name: "Cash Kurti" });
  const body = bag(product, 2100, { payBy: "cod" });
  assert.equal((await buy(body, shopper)).status, 201);
  const saved = await get(`orders/${body.id}`);
  assert.deepEqual([saved.stage, saved.paid, saved.advance, saved.payBy], ["confirmed", 0, 0, "cod"]);
  const mail = await until(() => emails(saved.reference).find((e) => /is confirmed/.test(e.subject)));
  assert.match(mail.text, /in cash when your parcel arrives/);
  const costly = await piece({ price: 25000 });
  no(await buy(bag(costly, 25000, { payBy: "cod" }), shopper), 409, "no-cod");
  ok(await act("order.stage", { order: body.id, from: "confirmed", to: "ready" }));
  ok(await act("order.dispatch", { order: body.id, method: "courier", courier: "Test Courier", tracking: "" }));
  assert.equal((await get(`orders/${body.id}`)).paid, 0);
  ok(await act("payment.add", { id: randomUUID(), order: body.id, kind: "received", amount: "2100", method: "cash", paidOn: inDays(0), note: "" }));
  assert.equal((await get(`orders/${body.id}`)).paid, 2100);
});

test("a new customer can order with cash before confirming the email, and the owner is told either way", async () => {
  const shopper = await person({ emailVerified: false });
  const body = bag(await piece({ name: "First Kurti" }), 2100, { payBy: "cod" });
  assert.equal((await buy(body, shopper)).status, 201);
  const mine = await call("GET", "/api/orders/my", undefined, { cookie: shopper.cookie });
  assert.deepEqual([mine.orders.length, mine.orders[0].id], [1, body.id]);
  const { reference } = await get(`orders/${body.id}`);
  const { notifications } = await call("GET", "/api/admin/notifications", undefined, { cookie: owner.cookie });
  assert.ok(notifications.some((one) => one.title.includes(reference)));
});

test("a change that is refused sends nothing", async () => {
  const { id } = await order({ stage: "ready", paid: 21000 });
  no(await act("order.stage", { order: id, from: "cutting", to: "stitching" }), 409, "changed");
  assert.equal((await messagesOf(id)).length, 0);
});

test("a failed email is tried again without arriving twice", async () => {
  const { id, reference } = await order({ stage: "quality-check", paid: 21000 });
  world.trouble.email = "cut";
  ok(await act("order.quality", passes(id)));
  const waiting = await until(async () => (await messagesOf(id)).find((m) => m.channel === "email" && m.problem));
  assert.equal(waiting.status, "waiting");
  world.trouble = {};
  await waiting.ref.update({ nextAt: new Date(0) });
  ok(await cron());
  assert.equal((await waiting.ref.get()).get("status"), "sent");
  assert.equal(emails(reference).length, 1);
});

test("a WhatsApp message that may have arrived is not repeated by itself", async () => {
  const { id, reference } = await order({ stage: "quality-check", paid: 21000 }, agreed);
  world.trouble.message = "cut";
  ok(await act("order.quality", passes(id)));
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
  const one = await order({ stage: "quality-check", paid: 21000 });
  world.trouble.resend = 422;
  ok(await act("order.quality", passes(one.id)));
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
    return fetch(`${apiOf(site)}/api/hooks/whatsapp`, { method: "POST", body: raw, headers: { "X-Hub-Signature-256": `sha256=${signed(raw, secret)}` } });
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

  const hello = (token) => fetch(`${apiOf(site)}/api/hooks/whatsapp?hub.mode=subscribe&hub.verify_token=${token}&hub.challenge=4711`);
  assert.equal(await (await hello(whatsapp.verify)).text(), "4711");
  assert.equal((await hello("wrong")).status, 403);
});

test("news that a WhatsApp message failed reaches staff", async () => {
  const { id } = await order({ stage: "quality-check", paid: 21000 }, agreed);
  ok(await act("order.quality", passes(id)));
  const sent = await until(async () => (await messagesOf(id)).find((m) => m.channel === "whatsapp" && m.status === "sent"));
  const raw = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: whatsapp.phoneId }, statuses: [{ id: sent.sentId, status: "failed", errors: [{ title: "Not on WhatsApp" }] }] } }] }] });
  await fetch(`${apiOf(site)}/api/hooks/whatsapp`, { method: "POST", body: raw, headers: { "X-Hub-Signature-256": `sha256=${signed(raw, whatsapp.appSecret)}` } });
  assert.match((await sent.ref.get()).get("problem"), /Not on WhatsApp/);
});

const box = { weight: "1.2", length: "30", breadth: "25", height: "8", ewaybill: "" };
const parcelOf = async (id) => (await get(`orders/${id}`)).parcel;
const courierSays = (awb, status, date, key = parcelKey) =>
  fetch(`${apiOf(site)}/api/hooks/parcels`, { method: "POST", body: JSON.stringify({ awb, shipment_status_id: status, current_status_id: 7, scans: [{ date }] }), headers: { "x-api-key": key, "Content-Type": "application/json" } });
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
  assert.equal((await call("GET", `/api/admin/labels/${id}`, undefined, { cookie: customer.cookie })).status, 403);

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
  assert.equal((await call("GET", "/admin/setup", undefined, { cookie: helper.cookie })).status, 307);
  assert.equal((await call("GET", "/admin/messages", undefined, { cookie: helper.cookie })).status, 307);
});

test("pages say which other websites they may use", async () => {
  const policy = (await call("GET", "/")).headers.get("content-security-policy");
  assert.match(policy, /default-src 'self'/);
  assert.match(policy, /frame-src https:\/\/\*\.razorpay\.com/);
  assert.match(policy, /frame-ancestors 'none'/);
});
