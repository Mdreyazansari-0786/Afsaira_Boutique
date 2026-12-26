// Sends real requests to the built website, with the Firestore emulator and a
// stand-in for Cloudinary that checks signatures. Run with: npm run test:backend
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { after, before, test } from "node:test";

const PORT = 3199;
const CLOUD = 3198;
const SECRET = "test-secret";
const site = `http://localhost:${PORT}`;
const project = process.env.GCLOUD_PROJECT ?? "demo-afsaira";
const docs = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${project}/databases/(default)/documents`;

const uploads = new Map();
const removed = [];
let failFrom = Infinity;
let cloud;
let server;

const start = (port, env) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (data) => String(data).includes("Ready") && resolve(child));
    child.on("exit", (code) => reject(new Error(`Website stopped (${code}). Run npm run build first.`)));
  });

const services = {
  ENQUIRIES_OPEN: "true",
  FIREBASE_PROJECT_ID: project,
  CLOUDINARY_URL: `cloudinary://test-key:${SECRET}@test-cloud?upload_prefix=http://localhost:${CLOUD}`,
};

before(async () => {
  cloud = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const type = request.headers["content-type"] ?? "";
    const fields = type.startsWith("multipart")
      ? Object.fromEntries([...body.toString("latin1").matchAll(/name="([^"]+)"\r\n(?:[^\r]+\r\n)*\r\n([\s\S]*?)\r\n--/g)].map((m) => [m[1], m[2]]))
      : Object.fromEntries(new URLSearchParams(body.toString()));
    const signed = Object.keys(fields).filter((k) => !["file", "signature", "api_key", "resource_type", "cloud_name"].includes(k)).sort().map((k) => `${k}=${fields[k]}`).join("&");
    const send = (status, value) => response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(value));
    if (createHash("sha1").update(signed + SECRET).digest("hex") !== fields.signature) return send(401, { error: { message: "Invalid Signature" } });
    if (request.url.endsWith("/destroy")) {
      removed.push(fields.public_id);
      uploads.delete(fields.public_id);
      return send(200, { result: "ok" });
    }
    if (Number(fields.public_id.split("/").pop()) >= failFrom) return send(500, { error: { message: "Storage is down" } });
    uploads.set(fields.public_id, fields);
    send(200, { public_id: fields.public_id, width: 10, height: 10, bytes: 100, format: "jpg", secure_url: "https://example.invalid/x" });
  });
  await new Promise((resolve, reject) => cloud.once("error", reject).listen(CLOUD, resolve));
  server = await start(PORT, services);
});
after(() => {
  server?.removeAllListeners("exit");
  server?.kill();
  cloud?.close();
});

const soon = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
const answers = {
  name: "Test Customer", phone: "+91 98765 43210", email: "Test@Example.com",
  garment: "kurti", garmentOther: "ignored", wearer: "woman", fabric: "own", fabricNote: "", occasion: "festive", occasionOther: "",
  method: "online", appointmentDate: "", appointmentTime: "", unit: "in",
  measurements: { bust: "36", waist: "30.5", hip: "38", shoulder: "14", sleeve: "17", topLength: "42", skirtLength: "40" }, measureNote: "",
  fit: "regular", notes: "Round neck", region: "delhi-ncr", city: "Delhi", pincode: "110001", date: soon, budget: "5,000",
  guardian: false, consent: true, understood: true,
};
const jpeg = () => new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)], { type: "image/jpeg" });

let visitor = 0;
async function send({ id = randomUUID(), change = {}, pictures = [], extra = {}, headers = {}, from = `10.0.0.${++visitor}`, to = site } = {}) {
  const body = new FormData();
  body.set("id", id);
  body.set("answers", JSON.stringify({ ...answers, ...change }));
  for (const [key, value] of Object.entries(extra)) body.set(key, value);
  for (const picture of pictures) body.append("pictures", picture, "a.jpg");
  const response = await fetch(`${to}/api/enquiries`, { method: "POST", body, headers: { Origin: to, "X-Forwarded-For": from, ...headers } });
  return { status: response.status, id, ...(await response.json()) };
}
const stored = async (id) => {
  const response = await fetch(`${docs}/enquiries/${id}`, { headers: { Authorization: "Bearer owner" } });
  return response.ok ? (await response.json()).fields : null;
};

test("saves a complete enquiry, tidied, with private pictures", async () => {
  const result = await send({ pictures: [jpeg(), jpeg()] });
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
  assert.equal(doc.pictures.arrayValue.values.length, 2);
  const upload = uploads.get(`afsaira/enquiries/${result.id}/1`);
  assert.equal(upload.type, "authenticated");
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

test("the server repeats every check", async () => {
  const cases = [
    [{ phone: "12345" }, "phone"], [{ consent: false }, "consent"], [{ understood: false }, "understood"],
    [{ wearer: "girl" }, "guardian"], [{ measurements: { bust: "360" } }, "measurements.bust"], [{ measurements: {} }, "measurements.hip"],
    [{ garment: "constructor" }, "garment"], [{ fabric: "toString" }, "fabric"], [{ date: "2020-01-01" }, "date"], [{ date: "2027-02-31" }, "date"],
    [{ method: "appointment" }, "appointmentDate"], [{ name: "x".repeat(81) }, "form"], [{ price: 1 }, "form"], [{ status: "approved" }, "form"],
    [{ measurements: { bust: "36", hack: "1" } }, "form"], [{ email: "nope" }, "email"], [{ budget: "-5" }, "budget"],
  ];
  for (const [change, field] of cases) {
    const result = await send({ change });
    assert.equal(result.status, 422, JSON.stringify(change));
    assert.ok(result.errors[field], `${field} is reported for ${JSON.stringify(change)}`);
    assert.equal(await stored(result.id), null);
  }
});

test("a girl's enquiry with a guardian, by appointment, is accepted", async () => {
  const result = await send({ change: { wearer: "girl", guardian: true, method: "appointment", appointmentDate: soon, appointmentTime: "morning" } });
  assert.equal(result.status, 201);
  const doc = await stored(result.id);
  assert.equal(doc.consent.mapValue.fields.guardian.booleanValue, true);
  assert.equal(doc.measurement.mapValue.fields.values, undefined);
});

test("refuses files that are not pictures, too many, or too large", async () => {
  assert.equal((await send({ pictures: [new Blob(["<svg onload=alert(1)>"], { type: "image/jpeg" })] })).code, "bad-picture");
  assert.equal((await send({ pictures: Array.from({ length: 6 }, jpeg) })).status, 400);
  assert.equal((await send({ pictures: [new Blob([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(900_000)])] })).code, "bad-picture");
  assert.equal((await send({ pictures: [new Blob([Buffer.alloc(4_400_000)])] })).status, 413);
});

test("refuses other websites, automated senders and broken requests", async () => {
  assert.equal((await send({ headers: { Origin: "https://evil.example" } })).status, 403);
  assert.equal((await send({ extra: { company: "Bot Ltd" } })).status, 400);
  assert.equal((await send({ id: "../../users/1" })).status, 400);
  assert.equal((await send({ extra: { answers: "{" } })).status, 400);
  const plain = await fetch(`${site}/api/enquiries`, { method: "POST", body: "hello", headers: { Origin: site } });
  assert.equal(plain.status, 400);
  assert.equal((await fetch(`${site}/api/enquiries`)).status, 405);
});

test("if a picture fails, nothing is saved, the rest is removed, and a retry works", async () => {
  failFrom = 2;
  const id = randomUUID();
  const failed = await send({ id, pictures: [jpeg(), jpeg()] });
  assert.equal(failed.status, 502);
  assert.equal(failed.reference, undefined);
  assert.equal(await stored(id), null);
  assert.ok(removed.includes(`afsaira/enquiries/${id}/1`));
  failFrom = Infinity;
  assert.equal((await send({ id, pictures: [jpeg(), jpeg()] })).status, 201);
});

test("limits repeated enquiries from one connection", async () => {
  const from = "10.9.9.9";
  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await send({ from })).status);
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
    assert.match(await (await fetch("http://localhost:3197/custom-stitching")).text(), /not switched on yet/);
  } finally {
    child.removeAllListeners("exit");
    child.kill();
  }
});
