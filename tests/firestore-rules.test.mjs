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
  return response.status;
};
const text = (stringValue) => ({ stringValue });

test("Firestore rules", async (t) => {
  assert.equal(await call("owner", "PATCH", "enquiries/one", { customerUid: text("asha"), status: text("new") }), 200);
  assert.equal(await call("owner", "PATCH", "enquiries/guest", { customerUid: { nullValue: null }, status: text("new") }), 200);
  assert.equal(await call("owner", "PATCH", "rateLimits/x", { count: { integerValue: "1" } }), 200);

  const asha = signedIn("asha");
  const other = signedIn("meera");
  const staff = signedIn("s1", { role: "staff" });
  const owner = signedIn("o1", { role: "owner" });

  await t.test("a visitor can read nothing", async () => {
    assert.equal(await call(null, "GET", "enquiries/one"), 403);
    assert.equal(await call(null, "GET", "enquiries"), 403);
  });
  await t.test("a customer reads only their own enquiry", async () => {
    assert.equal(await call(asha, "GET", "enquiries/one"), 200);
    assert.equal(await call(other, "GET", "enquiries/one"), 403);
    assert.equal(await call(asha, "GET", "enquiries/guest"), 403);
    assert.equal(await call(asha, "GET", "enquiries"), 403);
  });
  await t.test("staff and owner can read and list", async () => {
    for (const token of [staff, owner]) {
      assert.equal(await call(token, "GET", "enquiries/one"), 200);
      assert.equal(await call(token, "GET", "enquiries"), 200);
    }
    assert.equal(await call(signedIn("x", { role: "customer" }), "GET", "enquiries/one"), 403);
  });
  await t.test("no browser can write, not even staff", async () => {
    for (const token of [null, asha, staff, owner]) {
      assert.equal(await call(token, "PATCH", "enquiries/one", { status: text("approved") }), 403);
      assert.equal(await call(token, "PATCH", "enquiries/new", { status: text("new") }), 403);
      assert.equal(await call(token, "DELETE", "enquiries/one"), 403);
    }
  });
  await t.test("everything else is closed", async () => {
    assert.equal(await call(owner, "GET", "rateLimits/x"), 403);
    assert.equal(await call(owner, "PATCH", "settings/any", { a: text("b") }), 403);
  });
});
