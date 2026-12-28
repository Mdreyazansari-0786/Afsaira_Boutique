// The helper that prepares the live website's settings. Uses an invented key and no network.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { parseEnv } from "node:util";

const script = resolve("scripts/live-settings.mjs");
const place = () => mkdtempSync(join(tmpdir(), "afsaira-"));
const privateKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" });
const key = { type: "service_account", project_id: "sample-project", client_email: "sample@sample-project.iam.gserviceaccount.com", private_key: privateKey };

test("the key file becomes settings, and later answers are kept", () => {
  const cwd = place();
  writeFileSync(join(cwd, "key.json"), JSON.stringify(key));
  const run = (...args) => execFileSync(process.execPath, [script, ...args, "--offline"], { cwd, encoding: "utf8" });
  const read = () => parseEnv(readFileSync(join(cwd, ".env.live"), "utf8"));
  const said = run("key.json");
  assert.ok(!said.includes("PRIVATE KEY") && !said.includes(privateKey.slice(40, 90)));
  const first = read();
  assert.equal(first.FIREBASE_PROJECT_ID, "sample-project");
  assert.equal(first.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"), privateKey);
  assert.match(first.CRON_SECRET, /^[0-9a-f]{48}$/);
  assert.equal(first.ENQUIRIES_OPEN, "false");

  writeFileSync(join(cwd, ".env.live"), readFileSync(join(cwd, ".env.live"), "utf8").replace("CLOUDINARY_URL=", () => "CLOUDINARY_URL=cloudinary://a:$&b@c"));
  run("key.json");
  run();
  const again = read();
  assert.equal(again.CLOUDINARY_URL, "cloudinary://a:$&b@c");
  assert.equal(again.CRON_SECRET, first.CRON_SECRET);
  assert.equal(again.FIREBASE_PRIVATE_KEY, first.FIREBASE_PRIVATE_KEY);
});

test("another file is refused and nothing is written", () => {
  const cwd = place();
  writeFileSync(join(cwd, "other.json"), "{}");
  const run = (...args) => spawnSync(process.execPath, [script, ...args, "--offline"], { cwd, encoding: "utf8" });
  assert.match(run("other.json").stderr, /not a Firebase private key/);
  assert.match(run().stderr, /Start with the key file/);
  assert.throws(() => readFileSync(join(cwd, ".env.live")));
});

test("opening switches everything on, for this computer too", () => {
  const cwd = place();
  const run = (...args) => spawnSync(process.execPath, [script, ...args, "--offline"], { cwd, encoding: "utf8" });
  const read = (file) => parseEnv(readFileSync(join(cwd, file), "utf8"));
  assert.match(run("--open").stderr, /Start with the key file/);
  writeFileSync(join(cwd, "key.json"), JSON.stringify(key));
  run("key.json");
  assert.throws(() => read(".env.local"));
  writeFileSync(join(cwd, ".env.live"), `${readFileSync(join(cwd, ".env.live"), "utf8")}NEXT_PUBLIC_SITE_URL=https://shop.example\n`);
  writeFileSync(join(cwd, ".env.local"), "MINE=kept\nENQUIRIES_OPEN=false\n");
  const said = run("--open").stdout;
  assert.ok(!said.includes("PRIVATE KEY") && !said.includes(privateKey.slice(40, 90)));
  for (const file of [".env.live", ".env.local"]) {
    assert.equal(read(file).ENQUIRIES_OPEN, "true");
    assert.equal(read(file).ACCOUNTS_OPEN, "true");
    assert.equal(read(file).FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"), privateKey);
  }
  assert.equal(read(".env.local").MINE, "kept");
  assert.equal(read(".env.local").NEXT_PUBLIC_SITE_URL, undefined);
  assert.equal(read(".env.local").SITE_INDEXABLE, undefined);
});
