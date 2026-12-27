// Sends real requests to the built website, with the Firestore emulator and a
// stand-in for Cloudinary that checks signatures. Run with: npm run test:backend
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { appointmentAnswers, enquiryBody, formAnswers, inDays } from "./support/answers.mjs";
import { cloudinaryUrl, startCloudinary } from "./support/cloudinary.mjs";
import { startSite as start } from "./support/site.mjs";

const PORT = 3199;
const CLOUD = 3198;
const site = `http://localhost:${PORT}`;
const project = process.env.GCLOUD_PROJECT ?? "demo-afsaira";
const docs = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${project}/databases/(default)/documents`;

let cloud;
let server;

const services = {
  ENQUIRIES_OPEN: "true",
  FIREBASE_PROJECT_ID: project,
  CLOUDINARY_URL: cloudinaryUrl(CLOUD),
  CRON_SECRET: "test-cron",
};

before(async () => {
  cloud = await startCloudinary(CLOUD);
  server = await start(PORT, services);
  browser = (await permit()).cookie;
});
after(() => {
  server?.removeAllListeners("exit");
  server?.kill();
  cloud?.server.close();
});

const jpeg = (size = 200) => new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(size)], { type: "image/jpeg" });

let visitor = 0;
const headersFor = (to, from, more) => ({ Origin: to, "X-Forwarded-For": from, ...more });
/** Every enquiry has a mobile number of its own, unless a test gives one. The same answers twice count as one enquiry. */
const newPhone = () => `90000${String(10_000 + visitor)}`;
/** The upload permission of the browser that most tests play. */
let browser;
async function permit({ consent = true, cookie, from = `10.4.0.${++visitor}`, headers = {} } = {}) {
  const response = await fetch(`${site}/api/enquiries/pictures`, {
    method: "PUT", body: JSON.stringify({ consent }), headers: headersFor(site, from, { "Content-Type": "application/json", ...(cookie && { Cookie: cookie }), ...headers }),
  });
  const raw = response.headers.get("set-cookie");
  return { status: response.status, raw, cookie: raw?.split(";")[0], ...(await response.json()) };
}
async function send({ id = randomUUID(), base = formAnswers, change = {}, body, headers = {}, from = `10.0.0.${++visitor}`, to = site, cookie = browser } = {}) {
  const response = await fetch(`${to}/api/enquiries`, {
    method: "POST", body: typeof body === "string" ? body : JSON.stringify({ ...enquiryBody({ ...base, phone: newPhone(), ...change }, id), ...body }),
    headers: headersFor(to, from, { "Content-Type": "application/json", ...(cookie && { Cookie: cookie }), ...headers }),
  });
  return { status: response.status, id, ...(await response.json()) };
}
async function upload({ id = randomUUID(), file = jpeg(), cookie = browser, headers = {}, from = `10.1.0.${++visitor}`, to = site } = {}) {
  const body = new FormData();
  body.set("id", id);
  if (file) body.set("picture", file, "a.jpg");
  const response = await fetch(`${to}/api/enquiries/pictures`, { method: "POST", body, headers: headersFor(to, from, { ...(cookie && { Cookie: cookie }), ...headers }) });
  return { status: response.status, sent: id, ...(await response.json()) };
}
const takeBack = async (id, cookie = browser) =>
  (await fetch(`${site}/api/enquiries/pictures`, { method: "DELETE", body: JSON.stringify({ id }), headers: headersFor(site, "10.3.0.1", { "Content-Type": "application/json", Cookie: cookie }) })).status;
const inCloud = (id) => cloud.uploads.get(`afsaira/enquiries/${id}`);
const read = async (path) => {
  const response = await fetch(`${docs}/${path}`, { headers: { Authorization: "Bearer owner" } });
  return response.ok ? (await response.json()).fields : null;
};
const stored = (id) => read(`enquiries/${id}`);
test("saves a complete enquiry, tidied, with private pictures", async () => {
  const pictures = [(await upload()).id, (await upload()).id];
  const result = await send({ change: { pictures, pictureConsent: true, instructions: " Call after 5 pm ", phone: formAnswers.phone } });
  assert.equal(result.status, 201);
  assert.match(result.reference, /^AF-[2-9A-Z]{7}$/);
  const doc = await stored(result.id);
  assert.equal(doc.reference.stringValue, result.reference);
  assert.equal(doc.status.stringValue, "new");
  const customer = doc.customer.mapValue.fields;
  assert.equal(customer.phone.stringValue, "+919876543210");
  assert.equal(customer.email.stringValue, "test@example.com");
  const values = doc.measurement.mapValue.fields.values.mapValue.fields;
  assert.equal(values.waist.doubleValue, 30.5);
  assert.equal(values.skirtLength, undefined, "measurements of other garments are dropped");
  assert.ok("nullValue" in doc.garment.mapValue.fields.other);
  assert.equal(doc.delivery.mapValue.fields.budgetInRupees.integerValue, "5000");
  assert.equal(doc.delivery.mapValue.fields.line1.stringValue, "12 Sample Street");
  assert.equal(doc.instructions.stringValue, "Call after 5 pm");
  assert.deepEqual(doc.pictures.arrayValue.values.map((p) => p.mapValue.fields.publicId.stringValue), pictures.map((id) => `afsaira/enquiries/${id}`));
  assert.equal(inCloud(pictures[0]).fields.type, "authenticated");
  assert.equal(await read(`orders/${result.id}`), null, "an enquiry is never an order");
  assert.equal(await read(`appointments/${result.id}`), null);
});

test("sending the same enquiry again does not save it twice", async () => {
  const id = randomUUID();
  const [a, b] = await Promise.all([send({ id }), send({ id })]);
  const c = await send({ id });
  assert.deepEqual([a.status, b.status].every((s) => s === 201 || s === 200), true);
  assert.equal(a.reference, b.reference);
  assert.equal(c.status, 200);
  assert.equal(c.reference, a.reference);
});

test("the same answers sent again after a reload are still one enquiry", async () => {
  const phone = "9811100001";
  const [a, b] = await Promise.all([send({ change: { phone } }), send({ change: { phone } })]);
  assert.deepEqual([a.status, b.status].sort(), [200, 201]);
  assert.equal(a.reference, b.reference);
  assert.deepEqual([await stored(a.id), await stored(b.id)].filter(Boolean).length, 1);
  const later = await send({ change: { phone, name: ` ${formAnswers.name} ` } });
  assert.deepEqual([later.status, later.reference, later.inAccount], [200, a.reference, false], "spaces make no difference");
  const other = await send({ change: { phone, instructions: "A second one, for my sister" } });
  assert.equal(other.status, 201, "different answers are a different enquiry");
  assert.notEqual(other.reference, a.reference);
});

test("a day later, or once the first is deleted, the same answers are a new enquiry", async () => {
  const change = { phone: "9811100002" };
  const first = await send({ change });
  const keys = (await (await fetch(`${docs}/enquiryKeys?pageSize=300`, { headers: { Authorization: "Bearer owner" } })).json()).documents;
  const key = keys.find((k) => k.fields.enquiryId.stringValue === first.id);
  assert.ok(!key.name.includes("9811100002") && !JSON.stringify(key.fields).includes("9811100002"));
  await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/${key.name}?updateMask.fieldPaths=expiresAt`, {
    method: "PATCH", body: JSON.stringify({ fields: { expiresAt: { timestampValue: new Date(Date.now() - 1000).toISOString() } } }), headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
  });
  const second = await send({ change });
  assert.equal(second.status, 201);
  assert.notEqual(second.reference, first.reference);
  await fetch(`${docs}/enquiries/${second.id}`, { method: "DELETE", headers: { Authorization: "Bearer owner" } });
  assert.equal((await send({ change })).status, 201);
});

test("one mobile number can send six enquiries a day, whatever the connection", async () => {
  const statuses = [];
  for (let i = 0; i < 7; i++) statuses.push((await send({ change: { phone: "+91 98111 00003", instructions: `Outfit ${i}` } })).status);
  assert.deepEqual(statuses, [201, 201, 201, 201, 201, 201, 429]);
});

test("their own figures become a measurement record, and a request to be measured does not", async () => {
  const own = await send();
  const record = await read(`measurements/${own.id}-own`);
  assert.equal(record.source.stringValue, "customer");
  assert.equal(record.reference.stringValue, own.reference);
  assert.equal(record.values.mapValue.fields.waist.doubleValue, 30.5);
  assert.ok("nullValue" in record.customerUid && "nullValue" in record.by);
  const visit = await send({ base: appointmentAnswers });
  assert.equal(visit.status, 201);
  assert.equal(await read(`measurements/${visit.id}-own`), null);
  const refused = await send({ change: { consent: false } });
  assert.equal(await read(`measurements/${refused.id}-own`), null, "a refused enquiry leaves nothing behind");
});

test("the server repeats every check", async () => {
  const cases = [
    [{ phone: "12345" }, "phone"], [{ consent: false }, "consent"], [{ understood: false }, "understood"],
    [{ wearer: "girl" }, "guardian"], [{ measurements: { bust: "360" } }, "measurements.bust"], [{ measurements: {} }, "measurements.hip"],
    [{ line1: "" }, "line1"], [{ state: "" }, "state"], [{ pincode: "" }, "pincode"], [{ fit: "" }, "fit"], [{ unmeasured: true }, "method"],
    [{ garment: "constructor" }, "garment"], [{ fabric: "toString" }, "fabric"], [{ date: "2020-01-01" }, "date"], [{ date: "2027-02-31" }, "date"], [{ pictures: [randomUUID()] }, "pictureConsent"], [{ pictures: ["../x"], pictureConsent: true }, "form"],
    [{ method: "appointment" }, "appointmentDate"], [{ name: "Win now www.example.com" }, "name"], [{ name: "x".repeat(81) }, "form"], [{ price: 1 }, "form"], [{ status: "approved" }, "form"],
    [{ measurements: { bust: "36", hack: "1" } }, "form"], [{ email: "nope" }, "email"], [{ budget: "-5" }, "budget"],
  ];
  for (const [change, field] of cases) {
    const result = await send({ change });
    assert.equal(result.status, 422, JSON.stringify(change));
    assert.ok(result.errors[field], `${field} is reported for ${JSON.stringify(change)}`);
    assert.equal(await stored(result.id), null);
  }
});

const garments = {
  blouse: ["bust", "underbust", "waist", "shoulder", "sleeve", "upperArm", "blouseLength"],
  kurti: ["bust", "waist", "hip", "shoulder", "sleeve", "topLength"],
  suit: ["bust", "waist", "hip", "shoulder", "sleeve", "topLength", "bottomWaist", "bottomLength"],
  salwar: ["bottomWaist", "hip", "bottomLength", "ankle"],
  palazzo: ["bottomWaist", "hip", "bottomLength"],
  lehenga: ["bust", "underbust", "waist", "shoulder", "sleeve", "blouseLength", "bottomWaist", "hip", "skirtLength"],
  gown: ["bust", "waist", "hip", "shoulder", "sleeve", "gownLength"],
};
const sizes = {
  bust: "36", underbust: "31", waist: "30", hip: "38", shoulder: "14", sleeve: "17", upperArm: "11", blouseLength: "15", topLength: "42",
  bottomWaist: "31", bottomLength: "38", ankle: "14", skirtLength: "41", gownLength: "56",
};
for (const [garment, needed] of Object.entries(garments)) {
  test(`a ${garment} has its own measurements`, async () => {
    const without = await send({ change: { garment, measurements: {} } });
    assert.deepEqual(Object.keys(without.errors).sort(), needed.map((id) => `measurements.${id}`).sort());
    // Everything is sent, and only this garment's own fields are saved
    const saved = await stored((await send({ change: { garment, measurements: sizes } })).id);
    const kept = Object.keys(saved.measurement.mapValue.fields.values.mapValue.fields);
    assert.ok(needed.every((id) => kept.includes(id)));
    assert.ok(garment !== "salwar" || !kept.includes("bust"));
    assert.ok(!["kurti", "blouse", "gown"].includes(garment) || !kept.includes("bottomLength"));
  });
}

test("limits follow the unit", async () => {
  const cm = Object.fromEntries(garments.palazzo.map((id) => [id, "95"]));
  assert.equal((await send({ change: { garment: "palazzo", unit: "cm", measurements: cm } })).status, 201);
  assert.match((await send({ change: { garment: "palazzo", measurements: cm } })).errors["measurements.bottomWaist"], /14 to 70 inches/);
});

test("an appointment is saved as a request, with day, time, place and contact", async () => {
  const missing = await send({ base: appointmentAnswers, change: { appointmentDate: "", appointmentTime: "", visitAddress: "", visitCity: "", visitPincode: "12", visitContact: "other" } });
  assert.deepEqual(Object.keys(missing.errors).sort(), ["appointmentDate", "appointmentTime", "visitAddress", "visitCity", "visitName", "visitPhone", "visitPincode"]);
  const result = await send({ base: appointmentAnswers, change: { wearer: "girl", guardian: true, visitContact: "other", visitName: "Rani", visitPhone: "9811111111" } });
  assert.equal(result.status, 201);
  const doc = await stored(result.id);
  assert.equal(doc.consent.mapValue.fields.guardian.booleanValue, true);
  assert.equal(doc.measurement.mapValue.fields.values, undefined);
  const visit = await read(`appointments/${result.id}`);
  assert.equal(visit.status.stringValue, "requested");
  assert.ok("nullValue" in visit.confirmed);
  assert.equal(visit.preferredDate.stringValue, inDays(9));
  assert.equal(visit.preferredTime.stringValue, "evening");
  assert.equal(visit.where.stringValue, "Sector 18, near the metro, Noida, 201301");
  assert.equal(visit.customer.mapValue.fields.phone.stringValue, "+919811111111");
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
  assert.deepEqual([failed.status, failed.code, failed.id], [502, "not-saved", undefined]);
  assert.equal(await read(`uploads/${id}`), null);
  const refused = await send({ change: { pictures: [id], pictureConsent: true } });
  assert.deepEqual([refused.status, refused.code, refused.pictures], [409, "missing-pictures", [id]]);
  assert.equal(await stored(refused.id), null, "nothing is saved without its pictures");
  cloud.failing = false;
  assert.equal((await upload({ id })).status, 201);
  assert.equal((await upload({ id })).status, 201, "sending it twice is harmless");
  assert.equal((await send({ id: refused.id, change: { pictures: [id], pictureConsent: true } })).status, 201);
});

test("a picture belongs to one enquiry, and can be taken back only before that", async () => {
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

test("pictures whose enquiry is never sent are deleted after a day", async () => {
  const [old, fresh, sent] = [(await upload()).id, (await upload()).id, (await upload()).id];
  assert.equal((await send({ change: { pictures: [sent], pictureConsent: true } })).status, 201);
  const age = async (id) => {
    const body = JSON.stringify({ fields: { expiresAt: { timestampValue: new Date(Date.now() - 1000).toISOString() } } });
    await fetch(`${docs}/uploads/${id}?updateMask.fieldPaths=expiresAt`, { method: "PATCH", body, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" } });
  };
  await age(old);
  await age(sent);
  assert.equal((await fetch(`${site}/api/cron`, { headers: { Authorization: `Bearer ${services.CRON_SECRET}` } })).status, 200);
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
  const result = await (await fetch(`${site}/api/cron`, { headers: { Authorization: `Bearer ${services.CRON_SECRET}` } })).json();
  assert.ok(result.ok && result.expired >= 0);
  for (const kind of kinds) assert.deepEqual([await read(`${kind}/old`), Boolean(await read(`${kind}/current`))], [null, true], kind);
  // Without the scheduled job, sending an enquiry clears some too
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
  assert.equal((await fetch(`${site}/api/enquiries`)).status, 405);
});

test("limits repeated enquiries from one connection", async () => {
  const from = "10.9.9.9";
  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await send({ from, change: { instructions: `Number ${i}` } })).status);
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
    child.removeAllListeners("exit");
    child.kill();
  }
});
