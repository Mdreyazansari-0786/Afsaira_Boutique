// The script that makes the first administrator, against the local emulators.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { addUser, auth, db } from "./support/sample.mjs";

const run = (settings, ...words) => spawnSync(process.execPath, ["scripts/create-admin.mjs", ...words], { encoding: "utf8", input: "", env: { ...process.env, FIREBASE_PROJECT_ID: "demo-afsaira", ...settings } });
const newEmail = () => `admin-${randomUUID()}@example.com`;
const staff = async (uid) => (await db.collection("staff").doc(uid).get()).data();
async function signsIn(email, password) {
  const answer = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  return answer.ok;
}

test("a new administrator gets an account that works at once", async () => {
  const email = newEmail();
  const said = run({ ADMIN_EMAIL: email.toUpperCase(), ADMIN_NAME: "First Owner", ADMIN_PASSWORD: "Sample-pass-1" });
  assert.equal(said.status, 0, said.stderr);
  assert.ok(!(said.stdout + said.stderr).includes("Sample-pass-1"));
  const user = await auth.getUserByEmail(email);
  assert.equal(user.emailVerified, true);
  assert.deepEqual([(await staff(user.uid)).role, (await staff(user.uid)).name], ["owner", "First Owner"]);
  assert.ok(await signsIn(email, "Sample-pass-1"));

  const other = newEmail();
  assert.equal(run({ ADMIN_NAME: "Second Owner", ADMIN_PASSWORD: "Sample-pass-2" }, other).status, 0, "the email can follow the command");
  assert.ok(await signsIn(other, "Sample-pass-2"));
});

test("a confirmed account keeps its password, an unconfirmed one must get a new one", async () => {
  const [sure, unsure] = [newEmail(), newEmail()];
  const first = await addUser({ email: sure, password: "Their-own-1" });
  const second = await addUser({ email: unsure, password: "Stranger-1", emailVerified: false });
  assert.match(run({ ADMIN_EMAIL: sure, ADMIN_PASSWORD: "Another-pass-1" }).stdout, /password was not changed/);
  assert.ok(await signsIn(sure, "Their-own-1"));
  assert.equal((await staff(first)).role, "owner");

  assert.equal(run({ ADMIN_EMAIL: unsure }).status, 1, "nobody can type a password here");
  assert.equal(await staff(second), undefined);
  assert.equal(run({ ADMIN_EMAIL: unsure, ADMIN_PASSWORD: "Chosen-now-1" }).status, 0);
  assert.deepEqual([await signsIn(unsure, "Stranger-1"), await signsIn(unsure, "Chosen-now-1")], [false, true]);
  assert.equal((await auth.getUser(second)).emailVerified, true);
});

test("weak passwords, wrong emails and missing settings change nothing", async () => {
  const email = newEmail();
  for (const settings of [{ ADMIN_EMAIL: email, ADMIN_NAME: "A B", ADMIN_PASSWORD: "short1" }, { ADMIN_EMAIL: email, ADMIN_NAME: "A B", ADMIN_PASSWORD: "onlyletters" }, { ADMIN_EMAIL: "nobody", ADMIN_PASSWORD: "Sample-pass-1" }, { ADMIN_EMAIL: email }]) {
    assert.equal(run(settings).status, 1);
  }
  await assert.rejects(auth.getUserByEmail(email), { code: "auth/user-not-found" });
  assert.match(run({ FIREBASE_PROJECT_ID: "" }).stderr, /npm run setup/);
  assert.match(run({ FIREBASE_PROJECT_ID: "real-project" }).stderr, /must not be mixed/);
});
