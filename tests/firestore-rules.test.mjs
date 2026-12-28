// Checks firestore.rules against the local emulator. Run with: npm run test:backend
import assert from "node:assert/strict";
import { test } from "node:test";

const project = process.env.GCLOUD_PROJECT ?? "demo-afsaira";
const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${project}/databases/(default)/documents`;

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
/** The emulator accepts unsigned sign-in tokens, so any kind of visitor can be played. */
const signedIn = (uid, claims = {}) => `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: uid, user_id: uid, iat: 0, exp: 9999999999, aud: project, iss: `https://securetoken.google.com/${project}`, ...claims })}.`;

const call = async (token, method, path, fields) => {
  const response = await fetch(`${base}/${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: fields && JSON.stringify({ fields }),
  });
  // The emulator answers "busy" while another test holds a record. That is not its verdict.
  if (response.status === 409) return call(token, method, path, fields);
  return response.status;
};
const text = (stringValue) => ({ stringValue });

const shop = ["products/one", "gallery/one", "slots/one", "settings/store", "questions/one", "messages/one"];

test("Firestore rules", async (t) => {
  assert.equal(await call("owner", "PATCH", "enquiries/one", { customerUid: text("asha"), status: text("new") }), 200);
  assert.equal(await call("owner", "PATCH", "enquiries/guest", { customerUid: { nullValue: null }, status: text("new") }), 200);
  for (const path of ["enquiries/one/quotations/q1", "orders/one", "appointments/one", "customers/asha", "measurements/one", "uploads/one", "uploadPermits/one", "enquiryKeys/one", ...shop]) {
    assert.equal(await call("owner", "PATCH", path, { customerUid: text("asha") }), 200);
  }
  assert.equal(await call("owner", "PATCH", "rateLimits/x", { count: { integerValue: "1" } }), 200);

  const asha = signedIn("asha");
  const other = signedIn("meera");
  const staff = signedIn("s1", { role: "staff" });
  const owner = signedIn("o1", { role: "owner" });

  await t.test("a visitor can read nothing", async () => {
    assert.equal(await call(null, "GET", "enquiries/one"), 403);
    assert.equal(await call(null, "GET", "enquiries"), 403);
  });
  const kinds = ["uploads/one", "enquiries/one", "enquiries/one/quotations/q1", "orders/one", "appointments/one", "customers/asha", "measurements/one", "uploadPermits/one", "enquiryKeys/one", ...shop];
  await t.test("a customer reads nothing directly, not even their own records", async () => {
    for (const path of [...kinds, "enquiries/guest", "enquiries"]) {
      assert.equal(await call(asha, "GET", path), 403, path);
      assert.equal(await call(other, "GET", path), 403, path);
    }
  });
  await t.test("staff read nothing directly either, whatever their sign-in claims", async () => {
    for (const token of [staff, owner]) {
      for (const path of [...kinds, "enquiries", "staff/s1", "payments/one", "activity/one"]) assert.equal(await call(token, "GET", path), 403, path);
    }
  });
  await t.test("no browser can write, not even staff", async () => {
    for (const token of [null, asha, staff, owner]) {
      assert.equal(await call(token, "PATCH", "enquiries/one", { status: text("approved") }), 403);
      assert.equal(await call(token, "PATCH", "enquiries/new", { status: text("new") }), 403);
      assert.equal(await call(token, "DELETE", "enquiries/one"), 403);
      for (const path of kinds) assert.equal(await call(token, "PATCH", path, { status: text("approved") }), 403, path);
    }
  });
  await t.test("everything else is closed", async () => {
    assert.equal(await call(owner, "GET", "rateLimits/x"), 403);
    assert.equal(await call(owner, "PATCH", "settings/any", { a: text("b") }), 403);
    assert.equal(await call(asha, "PATCH", "staff/asha", { role: text("owner") }), 403);
  });
});
