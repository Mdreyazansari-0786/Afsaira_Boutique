// Sends real requests to the built website, with the Firestore emulator and a
// stand-in for Cloudinary that checks signatures. Run with: npm test
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { anySlot, bookingBody, formAnswers, homeAnswers, inDays } from "./support/answers.mjs";
import { cloudinaryUrl, startCloudinary } from "./support/cloudinary.mjs";
import { db, openForBusiness } from "./support/sample.mjs";
import { apiOf, startSite as start } from "./support/site.mjs";

const PORT = 3199;
const CLOUD = 3198;
const site = `http://localhost:${PORT}`;
const project = process.env.GCLOUD_PROJECT ?? "demo-afsaira";
const docs = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${project}/databases/(default)/documents`;

let cloud;
let server;

const services = {
  ENQUIRIES_OPEN: "true",
  // The real address has https, and so its cookies are for https only
  FRONTEND_URL: "https://shop.example",
  EXTRA_ORIGINS: `${site},http://localhost:3197`,
  FIREBASE_PROJECT_ID: project,
  CLOUDINARY_URL: cloudinaryUrl(CLOUD),
  CRON_SECRET: "test-cron",
};

before(async () => {
  await openForBusiness();
  cloud = await startCloudinary(CLOUD);
  server = await start(PORT, services);
  browser = (await permit()).cookie;
});
after(() => {
  server?.stop();
  cloud?.server.close();
});

const jpeg = (size = 200) => new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(size)], { type: "image/jpeg" });

let visitor = 0;
const headersFor = (to, from, more) => ({ Origin: to, "X-Forwarded-For": from, ...more });
/** Every booking has a mobile number of its own, unless a test gives one. The same answers twice count as one booking. */
const newPhone = () => `90000${String(10_000 + visitor)}`;
/** The upload permission of the browser that most tests play. */
let browser;
async function permit({ consent = true, cookie, from = `10.4.0.${++visitor}`, headers = {} } = {}) {
  const response = await fetch(`${apiOf(site)}/api/stitching/pictures`, {
    method: "PUT", body: JSON.stringify({ consent }), headers: headersFor(site, from, { "Content-Type": "application/json", ...(cookie && { Cookie: cookie }), ...headers }),
  });
  const raw = response.headers.get("set-cookie");
  return { ...(await response.json()), raw, cookie: raw?.split(";")[0], status: response.status };
}
async function send({ id = randomUUID(), base = formAnswers, change = {}, body, headers = {}, from = `10.0.0.${++visitor}`, to = site, cookie = browser } = {}) {
  const response = await fetch(`${apiOf(to)}/api/stitching/bookings`, {
    method: "POST", body: typeof body === "string" ? body : JSON.stringify({ ...bookingBody({ ...base, phone: newPhone(), ...change }, id), ...body }),
    headers: headersFor(to, from, { "Content-Type": "application/json", ...(cookie && { Cookie: cookie }), ...headers }),
  });
  return { id, ...(await response.json()), status: response.status };
}
async function upload({ id = randomUUID(), file = jpeg(), cookie = browser, headers = {}, from = `10.1.0.${++visitor}`, to = site } = {}) {
  const body = new FormData();
  body.set("id", id);
  if (file) body.set("picture", file, "a.jpg");
  const response = await fetch(`${apiOf(to)}/api/stitching/pictures`, { method: "POST", body, headers: headersFor(to, from, { ...(cookie && { Cookie: cookie }), ...headers }) });
  return { sent: id, ...(await response.json()), status: response.status };
}
const takeBack = async (id, cookie = browser) =>
  (await fetch(`${apiOf(site)}/api/stitching/pictures`, { method: "DELETE", body: JSON.stringify({ id }), headers: headersFor(site, "10.3.0.1", { "Content-Type": "application/json", Cookie: cookie }) })).status;
const inCloud = (id) => cloud.uploads.get(`afsaira/enquiries/${id}`);
const read = async (path) => {
  const response = await fetch(`${docs}/${path}`, { headers: { Authorization: "Bearer owner" } });
  return response.ok ? (await response.json()).fields : null;
};
const stored = (id) => read(`enquiries/${id}`);
const slotId = ({ visit = "store", date, time }) => `${visit}_${date}_${time.replace(":", "")}`;
const holders = async (slot) => (await db.doc(`slots/${slotId(slot)}`).get()).get("holders") ?? [];

test("a booking is saved whole, tidied, as a request that nobody has confirmed", async () => {
  const pictures = [(await upload()).id, (await upload()).id];
  const slot = anySlot();
  const result = await send({ base: homeAnswers, change: { ...slot, pictures, pictureConsent: true, notes: " Call after 5 pm ", phone: formAnswers.phone } });
  assert.equal(result.status, 201);
  assert.match(result.reference, /^AF-[2-9A-Z]{7}$/);
  const doc = (await db.doc(`enquiries/${result.id}`).get()).data();
  assert.deepEqual([doc.reference, doc.status, doc.customerUid, doc.garment.other, doc.instructions], [result.reference, "new", null, null, "Call after 5 pm"]);
  assert.deepEqual([doc.customer.phone, doc.customer.email], ["+919876543210", "test@example.com"]);
  assert.deepEqual([doc.delivery.line1, doc.delivery.pincode, doc.delivery.region], ["12 Sample Street", "201301", "Delhi NCR"]);
  assert.deepEqual(doc.pictures.map((p) => p.publicId), pictures.map((id) => `afsaira/enquiries/${id}`));
  assert.equal(inCloud(pictures[0]).fields.type, "authenticated");
  const visit = (await db.doc(`appointments/${result.id}`).get()).data();
  assert.deepEqual([visit.type, visit.status, visit.confirmed, visit.preferredDate, visit.preferredTime], ["home", "requested", null, slot.date, slot.time]);
  assert.equal(visit.where, "12 Sample Street, Near the metro, Noida, 201301");
  assert.ok((await holders({ visit: "home", ...slot })).includes(result.id), "the time is held");
  assert.equal(await read(`orders/${result.id}`), null, "a booking is never an order");
});

test("no body measurement is asked for, accepted or stored", async () => {
  for (const change of [{ measurements: { bust: "36" } }, { bust: "36" }, { unit: "in" }]) assert.ok((await send({ change })).errors.form, JSON.stringify(change));
  const { id } = await send();
  assert.ok(!/measure|bust|waist|shoulder/i.test(JSON.stringify([(await db.doc(`enquiries/${id}`).get()).data(), (await db.doc(`appointments/${id}`).get()).data()])));
  assert.equal((await db.collection("measurements").where("enquiryId", "==", id).get()).size, 0);
  const page = await (await fetch(`${site}/custom-stitching`)).text();
  assert.ok(!/name="[^"]*(bust|waist|hip|shoulder|sleeve|measure)/i.test(page));
  assert.ok([404, 405].includes((await fetch(`${apiOf(site)}/api/enquiries`, { method: "POST", body: "{}", headers: headersFor(site, "10.5.0.1") })).status), "the old form's address is gone");
  assert.equal((await fetch(`${apiOf(site)}/api/account/measurements`)).status, 503, "accounts are closed here, and there is no such address");
});

test("sending the same booking again does not save it twice", async () => {
  const id = randomUUID();
  const change = anySlot();
  const [a, b] = await Promise.all([send({ id, change }), send({ id, change })]);
  const c = await send({ id, change });
  assert.deepEqual([a.status, b.status].every((s) => s === 201 || s === 200), true);
  assert.equal(a.reference, b.reference);
  assert.equal(c.status, 200);
  assert.equal(c.reference, a.reference);
  assert.deepEqual((await holders(change)).filter((holder) => holder === id), [id]);
});

test("the same answers sent again after a reload are still one booking", async () => {
  const same = { phone: "9811100001", ...anySlot() };
  const [a, b] = await Promise.all([send({ change: same }), send({ change: same })]);
  assert.deepEqual([a.status, b.status].sort(), [200, 201]);
  assert.equal(a.reference, b.reference);
  assert.deepEqual([await stored(a.id), await stored(b.id)].filter(Boolean).length, 1);
  const later = await send({ change: { ...same, name: ` ${formAnswers.name} ` } });
  assert.deepEqual([later.status, later.reference, later.inAccount], [200, a.reference, false], "spaces make no difference");
  const other = await send({ change: { ...same, notes: "A second one, for my sister" } });
  assert.equal(other.status, 201, "different answers are a different booking");
  assert.notEqual(other.reference, a.reference);
});

test("a day later, or once the first is deleted, the same answers are a new booking", async () => {
  const change = { phone: "9811100002", ...anySlot() };
  const first = await send({ change });
  const [key] = (await db.collection("enquiryKeys").where("enquiryId", "==", first.id).get()).docs;
  assert.ok(!key.id.includes("9811100002") && !JSON.stringify(key.data()).includes("9811100002"));
  await key.ref.update({ expiresAt: new Date(Date.now() - 1000) });
  const second = await send({ change });
  assert.equal(second.status, 201);
  assert.notEqual(second.reference, first.reference);
  await db.doc(`enquiries/${second.id}`).delete();
  assert.equal((await send({ change })).status, 201);
});

test("one mobile number can send six bookings a day, whatever the connection", async () => {
  const statuses = [];
  for (let i = 0; i < 7; i++) statuses.push((await send({ change: { phone: "+91 98111 00003", notes: `Outfit ${i}` } })).status);
  assert.deepEqual(statuses, [201, 201, 201, 201, 201, 201, 429]);
});

test("the server repeats every check", async () => {
  const home = { ...homeAnswers, ...anySlot() };
  const cases = [
    [{ phone: "12345" }, "phone"], [{ consent: false }, "consent"], [{ visit: "studio" }, "visit"], [{ visit: "toString" }, "visit"],
    [{ wearer: "girl" }, "guardian"], [{ email: "" }, "email"], [{ email: "nope" }, "email"], [{ date: "soon" }, "date"], [{ time: "noon" }, "time"],
    [{ ...home, line1: "" }, "line1"], [{ ...home, city: "" }, "city"], [{ ...home, pincode: "12" }, "pincode"], [{ ...home, pincode: "400001" }, "pincode"],
    [{ garment: "constructor" }, "garment"], [{ garment: "other", garmentOther: "" }, "garmentOther"], [{ pictures: [randomUUID()] }, "pictureConsent"], [{ pictures: ["../x"], pictureConsent: true }, "form"],
    [{ name: "Win now www.example.com" }, "name"], [{ name: "x".repeat(81) }, "form"], [{ price: 1 }, "form"], [{ status: "approved" }, "form"], [{ idea: "../x" }, "form"],
  ];
  for (const [change, field] of cases) {
    const result = await send({ change });
    assert.equal(result.status, 422, JSON.stringify(change));
    assert.ok(result.errors[field], `${field} is reported for ${JSON.stringify(change)}`);
    assert.equal(await stored(result.id), null);
  }
});

test("a full time is refused, however many ask at once, and offered again when it is free", async () => {
  const slot = anySlot();
  await db.doc(`slots/${slotId(slot)}`).set({ type: "store", ...slot, holders: Array.from({ length: 19 }, (_, i) => `other-${i}`), expiresAt: new Date(Date.now() + 864e7) });
  const results = await Promise.all([1, 2, 3].map(() => send({ change: slot })));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
  assert.ok(results.filter((r) => r.status === 409).every((r) => r.code === "slot-taken"));
  assert.equal((await holders(slot)).length, 20);
  for (const { id } of results.filter((r) => r.status === 409)) assert.equal(await stored(id), null, "nothing is kept of it");
  const offered = async () => (await (await fetch(`${apiOf(site)}/api/stitching/slots?type=store`, { headers: headersFor(site, `10.6.0.${++visitor}`) })).json()).days.find((d) => d.date === slot.date).times.find((t) => t.time === slot.time).free;
  assert.equal(await offered(), false);
  await db.doc(`slots/${slotId(slot)}`).update({ holders: [] });
  assert.equal(await offered(), true);
  assert.equal((await send({ change: slot })).status, 201);
});

test("only times that AFSAIRA offers can be asked for", async () => {
  const { time } = anySlot();
  for (const slot of [{ date: "2020-01-01", time }, { date: inDays(0), time }, { date: inDays(200), time }, { date: inDays(9), time: "11:30" }]) {
    const result = await send({ change: slot });
    assert.deepEqual([result.status, result.code], [409, "slot-taken"], JSON.stringify(slot));
  }
  assert.equal((await fetch(`${apiOf(site)}/api/stitching/slots?type=anywhere`)).status, 400);
});

test("a design chosen in the gallery or the shop goes with the booking", async () => {
  const chosen = await send({ change: { idea: "sample-red-lehenga" } });
  const { idea } = (await db.doc(`enquiries/${chosen.id}`).get()).get("design");
  assert.equal(idea?.id ?? "gone", (await fetch(`${site}/product/sample-red-lehenga`)).status === 200 ? "sample-red-lehenga" : "gone");
  const unknown = await send({ change: { idea: "nothing-like-this" } });
  assert.deepEqual([unknown.status, (await db.doc(`enquiries/${unknown.id}`).get()).get("design.idea")], [201, null]);
});

test("a question from the contact page is saved once, for staff only", async () => {
  const id = randomUUID();
  const ask = async (change = {}, headers = {}) => {
    const response = await fetch(`${apiOf(site)}/api/contact`, { method: "POST", body: JSON.stringify({ id, name: "Meera", phone: "", email: "Meera@Example.com", text: "Do you stitch blouses?", consent: true, company: "", ...change }), headers: headersFor(site, `10.8.0.${++visitor}`, { "Content-Type": "application/json", ...headers }) });
    return { ...(await response.json()), status: response.status };
  };
  for (const [change, field] of [[{ consent: false }, "consent"], [{ email: "x" }, "email"], [{ text: "" }, "text"], [{ company: "Bot" }, "company"], [{ phone: "12" }, "phone"]]) assert.ok((await ask(change)).errors[field], field);
  assert.equal((await ask({}, { Origin: "https://evil.example" })).status, 403);
  assert.deepEqual([(await ask()).status, (await ask()).status], [201, 201]);
  const saved = (await db.doc(`questions/${id}`).get()).data();
  assert.deepEqual([saved.email, saved.phone, saved.done, saved.company], ["meera@example.com", null, false, undefined]);
});

test("pictures need consent, and must really be pictures of a sensible size", async () => {
  const without = await permit({ consent: false });
  assert.deepEqual([without.status, without.code, without.raw], [422, "no-consent", null]);
  assert.equal((await upload({ file: new Blob(["<svg onload=alert(1)>"], { type: "image/jpeg" }) })).code, "bad-picture");
  assert.equal((await upload({ file: jpeg(805_000) })).status, 413);
  assert.equal((await upload({ file: jpeg(4_000_000) })).status, 413);
  assert.equal((await upload({ file: null })).status, 400);
  assert.equal((await upload({ id: "../../users/1" })).status, 400);
  assert.equal((await upload({ headers: { Origin: "https://evil.example" } })).status, 403);
  const answer = await upload();
  assert.equal(answer.status, 201);
  assert.ok(!/cloudinary|test-key|test-secret|localhost/.test(JSON.stringify(answer)), "nothing about the storage is told");
  const six = [];
  for (let i = 0; i < 6; i++) six.push((await upload()).id);
  assert.ok((await send({ change: { pictures: six, pictureConsent: true } })).errors.pictures);
});

test("only a browser with our permission can upload, and only its own pictures can be used", async () => {
  assert.deepEqual([(await upload({ cookie: "" })).code, (await upload({ cookie: `afsaira-upload=${"x".repeat(43)}` })).code], ["no-permit", "no-permit"]);
  assert.equal((await permit({ headers: { Origin: "https://evil.example" } })).status, 403);
  const other = await permit();
  assert.match(other.raw, /HttpOnly/i);
  assert.match(other.raw, /Secure/i);
  assert.match(other.raw, /SameSite=strict/i);
  assert.equal((await permit({ cookie: other.cookie })).raw, null, "a permission that still lasts is kept");
  const { id } = await upload();
  assert.equal(await takeBack(id, other.cookie), 404);
  assert.ok(inCloud(id));
  assert.equal((await upload({ id, cookie: other.cookie })).code, "used");
  for (const cookie of [other.cookie, ""]) {
    const stolen = await send({ cookie, change: { pictures: [id], pictureConsent: true } });
    assert.deepEqual([stolen.status, stolen.code], [409, "missing-pictures"]);
  }
  assert.equal((await send({ change: { pictures: [id], pictureConsent: true } })).status, 201);
});

test("an upload permission runs out, and covers a limited number of pictures", async () => {
  const { cookie } = await permit();
  const { id } = await upload({ cookie });
  const secret = cookie.split("=")[1];
  const owner = (await read(`uploads/${id}`)).permit.stringValue;
  assert.notEqual(owner, secret, "the database never holds the secret itself");
  const change = (field, value) => fetch(`${docs}/uploadPermits/${owner}?updateMask.fieldPaths=${field}`, { method: "PATCH", body: JSON.stringify({ fields: { [field]: value } }), headers: { Authorization: "Bearer owner", "Content-Type": "application/json" } });
  await change("uploads", { integerValue: "40" });
  assert.equal((await upload({ cookie })).code, "too-many");
  await change("uploads", { integerValue: "1" });
  await change("expiresAt", { timestampValue: new Date(Date.now() - 1000).toISOString() });
  assert.equal((await upload({ cookie })).code, "no-permit");
  const fresh = await permit({ cookie });
  assert.ok(fresh.cookie && fresh.cookie !== cookie);
  assert.equal((await upload({ cookie: fresh.cookie })).status, 201);
});

test("a picture that storage refuses is not called uploaded, and can be tried again", async () => {
  cloud.failing = true;
  const id = randomUUID();
  const failed = await upload({ id });
  assert.deepEqual([failed.status, failed.code, failed.id], [502, "failed", undefined]);
  assert.equal(await read(`uploads/${id}`), null);
  const refused = await send({ change: { pictures: [id], pictureConsent: true } });
  assert.deepEqual([refused.status, refused.code, refused.pictures], [409, "missing-pictures", [id]]);
  assert.equal(await stored(refused.id), null, "nothing is saved without its pictures");
  cloud.failing = false;
  assert.equal((await upload({ id })).status, 201);
  assert.equal((await upload({ id })).status, 201, "sending it twice is harmless");
  assert.equal((await send({ id: refused.id, change: { pictures: [id], pictureConsent: true } })).status, 201);
});

test("a picture belongs to one booking, and can be taken back only before that", async () => {
  const [kept, unwanted] = [(await upload()).id, (await upload()).id];
  assert.equal(await takeBack(unwanted), 200);
  assert.equal(inCloud(unwanted), undefined);
  assert.equal(await takeBack(unwanted), 404);
  const first = await send({ change: { pictures: [kept], pictureConsent: true } });
  assert.equal(first.status, 201);
  assert.equal(await takeBack(kept), 404);
  assert.ok(inCloud(kept));
  assert.equal((await upload({ id: kept })).code, "used");
  assert.equal((await send({ change: { pictures: [kept], pictureConsent: true } })).code, "missing-pictures");
});

test("pictures whose booking is never sent are deleted after a day", async () => {
  const [old, fresh, sent] = [(await upload()).id, (await upload()).id, (await upload()).id];
  assert.equal((await send({ change: { pictures: [sent], pictureConsent: true } })).status, 201);
  const age = async (id) => {
    const body = JSON.stringify({ fields: { expiresAt: { timestampValue: new Date(Date.now() - 1000).toISOString() } } });
    await fetch(`${docs}/uploads/${id}?updateMask.fieldPaths=expiresAt`, { method: "PATCH", body, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" } });
  };
  await age(old);
  await age(sent);
  assert.equal((await fetch(`${apiOf(site)}/api/cron`, { headers: { Authorization: `Bearer ${services.CRON_SECRET}` } })).status, 200);
  assert.equal(inCloud(old), undefined);
  assert.equal(await read(`uploads/${old}`), null);
  assert.ok(inCloud(fresh));
  assert.ok(inCloud(sent), "a picture in an enquiry is never cleaned up");
});

test("records whose time is over are deleted by the website itself", async () => {
  const put = async (path, minutes) => {
    const body = JSON.stringify({ fields: { count: { integerValue: "1" }, expiresAt: { timestampValue: new Date(Date.now() + minutes * 60_000).toISOString() } } });
    assert.equal((await fetch(`${docs}/${path}`, { method: "PATCH", body, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" } })).status, 200);
  };
  const kinds = ["rateLimits", "messages", "uploadPermits", "enquiryKeys"];
  for (const kind of kinds) await Promise.all([put(`${kind}/old`, -5), put(`${kind}/current`, 60)]);
  const result = await (await fetch(`${apiOf(site)}/api/cron`, { headers: { Authorization: `Bearer ${services.CRON_SECRET}` } })).json();
  assert.ok(result.ok && result.expired >= 0);
  for (const kind of kinds) assert.deepEqual([await read(`${kind}/old`), Boolean(await read(`${kind}/current`))], [null, true], kind);
  // Without the scheduled job, sending a booking clears some too
  await put("enquiryKeys/older", -60 * 24 * 400);
  assert.equal((await send()).status, 201);
  for (let i = 0; i < 40 && (await read("enquiryKeys/older")); i++) await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(await read("enquiryKeys/older"), null);
});

test("refuses other websites, automated senders and broken requests", async () => {
  assert.equal((await send({ headers: { Origin: "https://evil.example" } })).status, 403);
  assert.equal((await send({ body: { company: "Bot Ltd" } })).status, 400);
  assert.equal((await send({ body: { status: "approved" } })).status, 400);
  assert.equal((await send({ id: "../../users/1" })).status, 400);
  assert.equal((await send({ body: "{" })).status, 400);
  assert.equal((await send({ headers: { "Content-Type": "text/plain" } })).status, 400);
  assert.equal((await fetch(`${apiOf(site)}/api/stitching/bookings`, { method: "PUT", headers: headersFor(site, "10.5.0.2") })).status, 404);
});

test("limits repeated bookings from one connection", async () => {
  const from = "10.9.9.9";
  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await send({ from, change: { notes: `Number ${i}` } })).status);
  assert.deepEqual(statuses, [201, 201, 201, 201, 201, 429]);
  const response = await fetch(`${docs}/rateLimits`, { headers: { Authorization: "Bearer owner" } });
  assert.ok(!(await response.text()).includes(from), "the address itself is never stored");
});

test("while booking is closed nothing is accepted and the page says so", async () => {
  const child = await start(3197, { ...services, ENQUIRIES_OPEN: "false" });
  try {
    const result = await send({ to: "http://localhost:3197" });
    assert.deepEqual([result.status, result.code], [503, "closed"]);
    assert.equal(await stored(result.id), null);
    assert.equal((await upload({ to: "http://localhost:3197" })).code, "closed");
    assert.match(await (await fetch("http://localhost:3197/custom-stitching")).text(), /not switched on yet/);
  } finally {
    child.stop();
  }
});
